type KPIProps = {

    title:string;
  
    value:string;
  
    description?:string;
  
  };
  
  
  export default function KPI({
  
    title,
  
    value,
  
    description,
  
  }:KPIProps){
  
  
  return (
  
  <div
  className="
  rounded-xl
  border
  bg-white
  p-6
  shadow-sm
  "
  >
  
  <p className="text-sm text-gray-500">
  {title}
  </p>
  
  
  <h2 className="
  mt-2
  text-3xl
  font-bold
  ">
  {value}
  </h2>
  
  
  {
  description &&
  
  <p className="mt-2 text-sm text-gray-400">
  {description}
  </p>
  
  }
  
  
  </div>
  
  );
  
  
  }