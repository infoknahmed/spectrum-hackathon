"use client";

import React, { createContext, useCallback, useContext, useReducer, useEffect, useRef } from "react";
import type { Customer, Product, Supplier, Invoice, Movement, PurchaseOrder } from "@/lib/golden-cache";

/* ------------------------------------------------------------------ */
/* State shape                                                         */
/* ------------------------------------------------------------------ */

export type BizState = {
  customers: Customer[];
  products: Product[];
  suppliers: Supplier[];
  invoices: Invoice[];
  movements: Movement[];
  pos: PurchaseOrder[];
  /** Next invoice sequence number (1-based). */
  nextInvoiceSeq: number;
  /** Whether the store has been hydrated from localStorage (or fell back to seeds). */
  hydrated: boolean;
};

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

type HydrationAction = {
  type: "HYDRATE";
  payload: {
    customers: Customer[];
    products: Product[];
    suppliers: Supplier[];
    invoices: Invoice[];
    movements: Movement[];
    pos: PurchaseOrder[];
    nextInvoiceSeq: number;
  };
};

type AddInvoiceAction = {
  type: "ADD_INVOICE";
  payload: Invoice;
};

type PostMovementAction = {
  type: "POST_MOVEMENT";
  payload: Movement;
};

type MarkInvoicePaidAction = {
  type: "MARK_INVOICE_PAID";
  payload: { id: string; paidPaise: number };
};

type AddPOAction = {
  type: "ADD_PO";
  payload: PurchaseOrder;
};

type UpdatePOStatusAction = {
  type: "UPDATE_PO_STATUS";
  payload: { id: string; status: PurchaseOrder["status"]; approvedAt?: string };
};

type ApproveReorderPOAction = {
  type: "APPROVE_REORDER_PO";
  payload: { poId: string; movement: Movement };
};

type RejectReorderPOAction = {
  type: "REJECT_REORDER_PO";
  payload: { poId: string };
};

type SetNextInvoiceSeqAction = {
  type: "SET_NEXT_INVOICE_SEQ";
  payload: number;
};

type EditProductAction = {
  type: "EDIT_PRODUCT";
  payload: { id: string; patch: Partial<Product> };
};

type PersistAction = {
  type: "PERSIST";
};

type BizAction =
  | HydrationAction
  | AddInvoiceAction
  | PostMovementAction
  | MarkInvoicePaidAction
  | AddPOAction
  | UpdatePOStatusAction
  | ApproveReorderPOAction
  | RejectReorderPOAction
  | SetNextInvoiceSeqAction
  | EditProductAction
  | PersistAction;

/* ------------------------------------------------------------------ */
/* Reducer                                                             */
/* ------------------------------------------------------------------ */

function bizReducer(state: BizState, action: BizAction): BizState {
  switch (action.type) {
    case "HYDRATE": {
      return {
        ...state,
        ...action.payload,
        hydrated: true,
      };
    }

    case "ADD_INVOICE": {
      return {
        ...state,
        invoices: [...state.invoices, action.payload],
      };
    }

    case "POST_MOVEMENT": {
      return {
        ...state,
        movements: [...state.movements, action.payload],
      };
    }

    case "MARK_INVOICE_PAID": {
      return {
        ...state,
        invoices: state.invoices.map((inv) =>
          inv.id === action.payload.id
            ? { ...inv, paidPaise: action.payload.paidPaise, status: "paid" }
            : inv
        ),
      };
    }

    case "ADD_PO": {
      return {
        ...state,
        pos: [...state.pos, action.payload],
      };
    }

    case "UPDATE_PO_STATUS": {
      return {
        ...state,
        pos: state.pos.map((po) =>
          po.id === action.payload.id
            ? {
                ...po,
                status: action.payload.status,
                approvedAt: action.payload.approvedAt,
              }
            : po
        ),
      };
    }

    case "APPROVE_REORDER_PO": {
      // Mark the PO approved and post the goods-receipt movement.
      return {
        ...state,
        pos: state.pos.map((po) =>
          po.id === action.payload.poId
            ? { ...po, status: "approved", approvedAt: new Date().toISOString() }
            : po
        ),
        movements: [...state.movements, action.payload.movement],
      };
    }

    case "REJECT_REORDER_PO": {
      return {
        ...state,
        pos: state.pos.map((po) =>
          po.id === action.payload.poId ? { ...po, status: "rejected" } : po
        ),
      };
    }

    case "SET_NEXT_INVOICE_SEQ": {
      return {
        ...state,
        nextInvoiceSeq: action.payload,
      };
    }

    case "EDIT_PRODUCT": {
      return {
        ...state,
        products: state.products.map((p) =>
          p.id === action.payload.id ? { ...p, ...action.payload.patch } : p
        ),
      };
    }

    case "PERSIST": {
      // Mutation-free; persistence is a side effect handled by the hook.
      return state;
    }

    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

type BizContextValue = {
  state: BizState;
  hydrate: (data: BizState) => void;
  addInvoice: (invoice: Invoice) => void;
  postMovement: (movement: Movement) => void;
  markInvoicePaid: (id: string, paidPaise: number) => void;
  addPO: (po: PurchaseOrder) => void;
  updatePOStatus: (id: string, status: PurchaseOrder["status"], approvedAt?: string) => void;
  approveReorderPO: (poId: string, movement: Movement) => void;
  rejectReorderPO: (poId: string) => void;
  setNextInvoiceSeq: (n: number) => void;
  editProduct: (id: string, patch: Partial<Product>) => void;
};

const BizContext = createContext<BizContextValue | null>(null);

export function useBiz(): BizContextValue {
  const ctx = useContext(BizContext);
  if (!ctx) {
    throw new Error("useBiz must be used within a BizProvider");
  }
  return ctx;
}

/* ------------------------------------------------------------------ */
/* Provider                                                            */
/* ------------------------------------------------------------------ */

const STORAGE_KEY = "opspilot_biz_state_v1";

type ProviderProps = {
  children: React.ReactNode;
  /** Golden seeds (imported from golden-cache). Passed so the component stays
      testable and the import side-effect is explicit. */
  seeds: {
    customers: Customer[];
    products: Product[];
    suppliers: Supplier[];
    invoices: Invoice[];
    pos: PurchaseOrder[];
  };
};

export function BizProvider({ children, seeds }: ProviderProps) {
  const [state, dispatch] = useReducer(bizReducer, {
    customers: [],
    products: [],
    suppliers: [],
    invoices: [],
    movements: [],
    pos: [],
    nextInvoiceSeq: 1,
    hydrated: false,
  });

  // Persist to localStorage on every state change (except hydration and
  // persist-in-progress). Persist is best-effort: wrapped in try/catch so a
  // full storage error never blocks the UI.
  const prevHydratedRef = useRef(false);

  useEffect(() => {
    if (!state.hydrated) return;
    try {
      const payload = {
        customers: state.customers,
        products: state.products,
        suppliers: state.suppliers,
        invoices: state.invoices,
        movements: state.movements,
        pos: state.pos,
        nextInvoiceSeq: state.nextInvoiceSeq,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage full or unavailable — not fatal.
    }
  }, [state]);

  // Hydrate once on mount: try localStorage first, fall back to golden seeds.
  useEffect(() => {
    const mounted = true;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          customers: Customer[];
          products: Product[];
          suppliers: Supplier[];
          invoices: Invoice[];
          movements: Movement[];
          pos: PurchaseOrder[];
          nextInvoiceSeq: number;
        };
        if (mounted && parsed && parsed.customers && parsed.products) {
          dispatch({
            type: "HYDRATE",
            payload: {
              customers: parsed.customers,
              products: parsed.products,
              suppliers: parsed.suppliers ?? [],
              invoices: parsed.invoices ?? [],
              movements: parsed.movements ?? [],
              pos: parsed.pos ?? [],
              nextInvoiceSeq: Number.isFinite(parsed.nextInvoiceSeq)
                ? parsed.nextInvoiceSeq
                : 1,
            },
          });
        }
      }
    } catch {
      // Corrupt storage — fall through to seeds.
    }

    if (!mounted) return;
    // Fallback: hydrate from seeds when storage is empty or unreadable.
    dispatch({
      type: "HYDRATE",
      payload: {
        customers: seeds.customers,
        products: seeds.products,
        suppliers: seeds.suppliers,
        invoices: seeds.invoices,
        movements: [],
        pos: seeds.pos,
        nextInvoiceSeq: 1,
      },
    });
  }, [seeds]);

  const hydrate = useCallback((data: BizState) => {
    dispatch({ type: "HYDRATE", payload: data });
  }, []);

  const addInvoice = useCallback((invoice: Invoice) => {
    dispatch({ type: "ADD_INVOICE", payload: invoice });
  }, []);

  const postMovement = useCallback((movement: Movement) => {
    dispatch({ type: "POST_MOVEMENT", payload: movement });
  }, []);

  const markInvoicePaid = useCallback((id: string, paidPaise: number) => {
    dispatch({ type: "MARK_INVOICE_PAID", payload: { id, paidPaise } });
  }, []);

  const addPO = useCallback((po: PurchaseOrder) => {
    dispatch({ type: "ADD_PO", payload: po });
  }, []);

  const updatePOStatus = useCallback(
    (id: string, status: PurchaseOrder["status"], approvedAt?: string) => {
      dispatch({ type: "UPDATE_PO_STATUS", payload: { id, status, approvedAt } });
    },
    []
  );

  const approveReorderPO = useCallback((poId: string, movement: Movement) => {
    dispatch({ type: "APPROVE_REORDER_PO", payload: { poId, movement } });
  }, []);

  const rejectReorderPO = useCallback((poId: string) => {
    dispatch({ type: "REJECT_REORDER_PO", payload: { poId } });
  }, []);

  const setNextInvoiceSeq = useCallback((n: number) => {
    dispatch({ type: "SET_NEXT_INVOICE_SEQ", payload: n });
  }, []);

  const editProduct = useCallback((id: string, patch: Partial<Product>) => {
    dispatch({ type: "EDIT_PRODUCT", payload: { id, patch } });
  }, []);

  return (
    <BizContext.Provider
      value={{
        state,
        hydrate,
        addInvoice,
        postMovement,
        markInvoicePaid,
        addPO,
        updatePOStatus,
        approveReorderPO,
        rejectReorderPO,
        setNextInvoiceSeq,
        editProduct,
      }}
    >
      {children}
    </BizContext.Provider>
  );
}
