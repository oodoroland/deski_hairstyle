"use client";

import { useState } from "react";
import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { SearchField } from "@/components/ui/search-field";
import { SkeletonRows } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/format-date";
import { formatNaira } from "@/lib/money";
import { useOrders } from "../order-queries";
import {
    ORDER_STATUSES,
    SOURCE_LABELS,
    STATUS_LABELS,
    formatPhone,
    type OrderSource,
    type OrderStatus,
} from "../order-schemas";
import { SOURCE_ICONS } from "../order-display";
import { StatusBadge } from "./status-badge";
import { useDebouncedSearch } from "./use-debounced-search";
import table from "@/components/ui/table.module.css";
import styles from "./order-list.module.css";

const COLUMNS = 6;

type OrderListProps = {
    /** One customer's orders, on their page: no search, no customer column. */
    customerId?: string;
};

/** Orders newest first. Pending ones still hold stock and need completing or cancelling. */
export function OrderList({ customerId }: OrderListProps = {}) {
    const { search, setSearch, query } = useDebouncedSearch();
    const [status, setStatus] = useState<OrderStatus | "">("");
    const [page, setPage] = useState(1);
    const filters = { page, q: query, status, ...(customerId ? { customerId } : {}) };
    const columns = customerId ? COLUMNS - 1 : COLUMNS;
    const orders = useOrders(filters);
    const data = orders.data;
    const refreshing = orders.isPlaceholderData;
    const pageCount = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

    return (
        <div className={styles.stack}>
            <div className={styles.toolbar}>
                {!customerId && (
                    <SearchField
                        label="Search orders"
                        value={search}
                        onChange={(value) => {
                            setSearch(value);
                            setPage(1);
                        }}
                        placeholder="Order number, customer name or phone"
                        className={styles.search}
                    />
                )}
                <div role="radiogroup" aria-label="Show orders" className={styles.tabs}>
                    {(["", ...ORDER_STATUSES] as const).map((value) => (
                        <label key={value || "all"} className={styles.tab}>
                            <input
                                type="radio"
                                name="order-status"
                                checked={status === value}
                                onChange={() => {
                                    setStatus(value);
                                    setPage(1);
                                }}
                                className="visually-hidden"
                            />
                            {value ? STATUS_LABELS[value] : "All"}
                        </label>
                    ))}
                </div>
            </div>

            {orders.isError ? (
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => orders.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(orders.error)}
                </Alert>
            ) : (
                <div className={table.wrap}>
                    <table
                        className={`${table.table} ${styles.table} ${refreshing ? table.refreshing : ""}`}
                        aria-busy={orders.isPending || refreshing}
                    >
                        <thead>
                            <tr>
                                <th scope="col">Order</th>
                                {!customerId && <th scope="col">Customer</th>}
                                <th scope="col">From</th>
                                <th scope="col">Total</th>
                                <th scope="col">Status</th>
                                <th scope="col">Date</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data === undefined ? (
                                <SkeletonRows
                                    columns={columns}
                                    label="Loading orders"
                                    rowHeight={65}
                                />
                            ) : data.items.length === 0 ? (
                                <tr>
                                    <td colSpan={columns} className={table.empty}>
                                        {query || status
                                            ? "No orders match."
                                            : "No orders yet. Record the first one with New order."}
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((order) => (
                                    <tr key={order.id}>
                                        <td>
                                            <Link
                                                href={`/dashboard/orders/${order.id}`}
                                                className={styles.link}
                                            >
                                                {order.number}
                                            </Link>
                                            <div className={styles.muted}>
                                                {order.itemCount}{" "}
                                                {order.itemCount === 1 ? "item" : "items"}
                                            </div>
                                        </td>
                                        {!customerId && (
                                            <td>
                                                {order.customerName}
                                                <div className={styles.muted}>
                                                    {formatPhone(order.customerPhone)}
                                                </div>
                                            </td>
                                        )}
                                        <td>
                                            <SourceLabel source={order.source} />
                                        </td>
                                        <td className={styles.amount}>
                                            {formatNaira(order.totalKobo)}
                                        </td>
                                        <td>
                                            <StatusBadge status={order.status} />
                                        </td>
                                        <td className={styles.muted}>
                                            {formatDateTime(order.createdAt)}
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}
            <Pagination page={page} pageCount={pageCount} onChange={setPage} />
        </div>
    );
}

function SourceLabel({ source }: { source: OrderSource }) {
    const Icon = SOURCE_ICONS[source];
    return (
        <span className={styles.source}>
            <Icon size={16} className={styles.sourceIcon} />
            {SOURCE_LABELS[source]}
        </span>
    );
}
