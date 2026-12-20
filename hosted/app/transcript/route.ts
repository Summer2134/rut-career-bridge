import {env} from 'cloudflare:workers'
import {serve} from '../service'
export const dynamic='force-dynamic'
export async function GET(req:Request){return serve(req,env,null)}
