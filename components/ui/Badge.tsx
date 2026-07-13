import React from "react";


export default function Badge({

children,

}:{

children:React.ReactNode;

}){


return (

<span
className="
inline-flex
rounded-full
bg-slate-100
px-3
py-1
text-xs
font-medium
text-slate-700
"
>

{children}

</span>

);


}