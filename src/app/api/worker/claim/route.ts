import { NextResponse } from "next/server";
import { claimDueJobs } from "@/lib/publishing/queue";
export async function POST(request:Request){
 const secret=process.env.WORKER_SECRET;if(!secret)return NextResponse.json({error:"Worker is not configured"},{status:503});
 if(request.headers.get("authorization")!==`Bearer ${secret}`)return NextResponse.json({error:"Unauthorized"},{status:401});
 const jobs=await claimDueJobs(10);return NextResponse.json({jobs});
}
