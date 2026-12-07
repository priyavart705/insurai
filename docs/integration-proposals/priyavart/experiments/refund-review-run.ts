import { compareRefundFlags } from "./refund-review";

// Output deliberately contains only fixed case IDs, labels, flags and aggregates.
console.log(JSON.stringify(compareRefundFlags(), null, 2));
