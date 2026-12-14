import { identity } from "@/lib/access";
import { guestEmail } from "@/lib/auth";
import { WorkflowError } from "./evidence";

export async function mutation(request:Request, work:()=>Promise<unknown>) {
  const user = await identity();
  if (!user) return Response.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  if (user.email === guestEmail) return Response.json({ error: "READ_ONLY_DEMO" }, { status: 403 });
  const origin=request.headers.get("origin");
  if(origin&&origin!==new URL(request.url).origin) return Response.json({error:"FORBIDDEN_ORIGIN"},{status:403});
  try {
    return Response.json(await work(),{status:201});
  } catch(error) {
    if(error instanceof WorkflowError) return Response.json({error:error.message},{status:error.status});
    if(error instanceof SyntaxError || error instanceof TypeError) return Response.json({error:"INVALID_REQUEST"},{status:400});
    throw error;
  }
}
