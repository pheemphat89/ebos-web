import Logo from "./Logo";
import Navigation from "./Navigation";


export default function Sidebar() {

  return (

    <aside
      className="
      hidden
      lg:flex
      h-screen
      w-72
      flex-col
      border-r
      bg-white
      p-6
      "
    >

      <Logo />

      <div className="mt-10">

        <Navigation />

      </div>


      <div className="mt-auto">

        <div
          className="
          rounded-xl
          bg-slate-100
          p-4
          "
        >

          <p className="text-sm font-semibold">
            EBOS Pro
          </p>

          <p className="mt-1 text-xs text-gray-500">
            AI Business Intelligence
          </p>

        </div>

      </div>


    </aside>

  );

}