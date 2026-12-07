import { hostedHttp } from "@/server/hosted/http";
export async function POST(request: Request) { return hostedHttp(request, "interact"); }
