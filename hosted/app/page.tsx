import shell from "./shell.json";
import { chatGPTSignInPath } from "./chatgpt-auth";
export default function Home() {
  return (
    <>
      <div
        id="bridge"
        data-login={chatGPTSignInPath("/?legacy=1")}
        dangerouslySetInnerHTML={{ __html: shell }}
      />
      <script defer src="/portal.js"></script>
    </>
  );
}
