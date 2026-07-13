import {
    Bell,
    Search,
  } from "lucide-react";
  
  
  export default function Topbar(){
  
    return (
  
      <header
        className="
        flex
        h-16
        items-center
        justify-between
        border-b
        bg-white
        px-6
        "
      >
  
  
        <div
          className="
          flex
          items-center
          gap-3
          rounded-lg
          border
          px-3
          py-2
          "
        >
  
          <Search size={18}/>
  
          <input
            placeholder="Search business data..."
            className="
            outline-none
            text-sm
            "
          />
  
        </div>
  
  
  
        <div className="flex items-center gap-4">
  
  
          <button>
            <Bell size={20}/>
          </button>
  
  
          <div
            className="
            flex
            h-9
            w-9
            items-center
            justify-center
            rounded-full
            bg-slate-900
            text-white
            font-bold
            "
          >
            K
          </div>
  
  
        </div>
  
  
      </header>
  
    );
  
  }