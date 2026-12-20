import {env} from 'cloudflare:workers'
import {getChatGPTUser} from '../../chatgpt-auth'
import {serve} from '../../service'
export const dynamic='force-dynamic'
export async function POST(req:Request){return serve(req,env,await getChatGPTUser())}
