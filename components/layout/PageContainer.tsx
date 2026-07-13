import React from "react";


export default function PageContainer({

  children,

}:{

  children: React.ReactNode;

}){


  return (

    <main
      className="
      flex-1
      overflow-y-auto
      bg-slate-50
      p-6
      "
    >

      {children}

    </main>

  );

}