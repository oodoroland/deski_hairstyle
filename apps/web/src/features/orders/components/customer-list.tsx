"use client";

import { useState } from "react";
import Link from "next/link";
import { Eye, Pencil } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import { SearchField } from "@/components/ui/search-field";
import { SkeletonRows } from "@/components/ui/skeleton";
import { SortHeader } from "@/components/ui/sort-header";
import { errorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/format-date";
import { formatNaira } from "@/lib/money";
import type { CustomerFilters } from "../orders-api";
import { useCustomers } from "../order-queries";
import { formatPhone, type CustomerSort } from "../order-schemas";
import { CustomerIdentity } from "./customer-identity";
import { useDebouncedSearch } from "./use-debounced-search";
import table from "@/components/ui/table.module.css";
import styles from "./customer-list.module.css";

const COLUMNS = 7;

/**
 * Everyone who has ordered. Cancelled orders are not counted as orders, and
 * only completed orders count towards what a customer has spent.
 */
export function CustomerList() {
    const { search, setSearch, query } = useDebouncedSearch();
    const [order, setOrder] = useState<Pick<CustomerFilters, "sort" | "dir">>({
        sort: "lastOrder",
        dir: "desc",
    });
    const [page, setPage] = useState(1);
    const customers = useCustomers({ page, q: query, ...order });
    const data = customers.data;
    const refreshing = customers.isPlaceholderData;
    const total = data?.total ?? 0;
    const pageCount = data ? Math.max(1, Math.ceil(total / data.limit)) : 1;
    const first = data ? (page - 1) * data.limit + 1 : 0;

    const sortHeader = (key: CustomerSort, label: string) => (
        <SortHeader
            sortKey={key}
            label={label}
            current={order}
            onSort={(sort, dir) => {
                setOrder({ sort, dir });
                setPage(1);
            }}
            firstDir={key === "name" ? "asc" : "desc"}
        />
    );

    return (
        <div className={styles.stack}>
            <SearchField
                label="Search customers"
                value={search}
                onChange={(value) => {
                    setSearch(value);
                    setPage(1);
                }}
                placeholder="Name or phone number"
                className={styles.search}
            />
            {customers.isError ? (
                <Alert
                    action={
                        <Button variant="secondary" onClick={() => customers.refetch()}>
                            Retry
                        </Button>
                    }
                >
                    {errorMessage(customers.error)}
                </Alert>
            ) : (
                <div className={table.wrap}>
                    <table
                        className={`${table.table} ${styles.table} ${refreshing ? table.refreshing : ""}`}
                        aria-busy={customers.isPending || refreshing}
                    >
                        <thead>
                            <tr>
                                {sortHeader("name", "Customer")}
                                <th scope="col">Phone</th>
                                <th scope="col">Email</th>
                                {sortHeader("orders", "Orders")}
                                {sortHeader("spent", "Total Spent")}
                                {sortHeader("lastOrder", "Last Order")}
                                <th scope="col" className={styles.actionsHeader}>
                                    Actions
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {data === undefined ? (
                                <SkeletonRows
                                    columns={COLUMNS}
                                    label="Loading customers"
                                    rowHeight={65}
                                />
                            ) : data.items.length === 0 ? (
                                <tr>
                                    <td colSpan={COLUMNS} className={table.empty}>
                                        {query
                                            ? "No customers match."
                                            : "No customers yet. They are added when you record an order."}
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((customer) => (
                                    <tr key={customer.id}>
                                        <td className={styles.customerCell}>
                                            <CustomerIdentity customer={customer} />
                                        </td>
                                        <td data-label="Phone" className={styles.nowrap}>
                                            {formatPhone(customer.phone)}
                                        </td>
                                        <td data-label="Email" className={styles.email}>
                                            {customer.email ?? (
                                                <span className={styles.muted}>None</span>
                                            )}
                                        </td>
                                        <td data-label="Orders">
                                            <span className={styles.count}>
                                                {customer.orderCount}
                                            </span>
                                            {customer.cancelledCount > 0 && (
                                                <span className={styles.cancelled}>
                                                    {customer.cancelledCount} cancelled
                                                </span>
                                            )}
                                        </td>
                                        <td data-label="Total spent" className={styles.spent}>
                                            {formatNaira(customer.totalSpentKobo)}
                                        </td>
                                        <td data-label="Last order" className={styles.nowrap}>
                                            {customer.lastOrderAt ? (
                                                formatDate(customer.lastOrderAt)
                                            ) : (
                                                <span className={styles.muted}>None</span>
                                            )}
                                        </td>
                                        <td className={styles.actionsCell}>
                                            <Link
                                                href={`/dashboard/customers/${customer.id}`}
                                                className={styles.iconLink}
                                                aria-label={`View ${customer.name}`}
                                                title="View"
                                            >
                                                <Eye size={18} aria-hidden />
                                            </Link>
                                            <Link
                                                href={`/dashboard/customers/${customer.id}?edit=1`}
                                                className={styles.iconLink}
                                                aria-label={`Edit ${customer.name}`}
                                                title="Edit"
                                            >
                                                <Pencil size={18} aria-hidden />
                                            </Link>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}
            {data !== undefined && total > 0 && (
                <div className={styles.footer}>
                    <p className={styles.muted}>
                        Showing {first}–{first + data.items.length - 1} of{" "}
                        {total.toLocaleString("en-NG")} {total === 1 ? "customer" : "customers"}
                    </p>
                    <Pagination page={page} pageCount={pageCount} onChange={setPage} />
                </div>
            )}
        </div>
    );
}
