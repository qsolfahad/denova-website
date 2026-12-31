import { Logo } from "./brand";

/** Opening curtain, once per browser session. Pure CSS: it clears itself even if scripts fail. */
export function Intro() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{if(sessionStorage.getItem("denova.intro"))document.documentElement.dataset.intro="seen";else sessionStorage.setItem("denova.intro","1")}catch(e){}`,
        }}
      />
      <div className="intro pointer-events-none fixed inset-0 z-[70] grid place-items-center bg-black text-champagne" aria-hidden="true">
        <Logo className="w-[min(62vw,26rem)]" />
      </div>
    </>
  );
}
