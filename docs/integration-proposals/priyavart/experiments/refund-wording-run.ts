import { measureRefundWording } from "./refund-wording";

// Closed synthetic inputs only. The output deliberately excludes candidate text.
console.log(JSON.stringify(measureRefundWording(), null, 2));
