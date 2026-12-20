import shell from "./shell.json";
import { chatGPTSignInPath, chatGPTSignOutPath } from "./chatgpt-auth";
export default function Home() {
  return (
    <>
      <div
        id="bridge"
        data-login={chatGPTSignInPath("/?profile=1")}
        data-logout={chatGPTSignOutPath("/")}
        dangerouslySetInnerHTML={{ __html: shell }}
      />
      <script defer src="/portal.js"></script>
    </>
  );
}
