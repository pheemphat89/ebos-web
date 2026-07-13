import {
    LayoutDashboard,
    Calculator,
    Tags,
    ShoppingCart,
    BarChart3,
    Settings,
  } from "lucide-react";
  
  
  const navigation = [
    {
      name: "Dashboard",
      icon: LayoutDashboard,
      href: "/dashboard",
    },
    {
      name: "Smart Costing",
      icon: Calculator,
      href: "/costing",
    },
    {
      name: "Pricing",
      icon: Tags,
      href: "/pricing",
    },
    {
      name: "Sales",
      icon: ShoppingCart,
      href: "/sales",
    },
    {
      name: "Analytics",
      icon: BarChart3,
      href: "/analytics",
    },
    {
      name: "Settings",
      icon: Settings,
      href: "/settings",
    },
  ];
  
  
  export default function Navigation() {
    return (
      <nav className="space-y-2">
  
        {navigation.map((item) => {
  
          const Icon = item.icon;
  
          return (
            <a
              key={item.name}
              href={item.href}
              className="
                flex items-center gap-3
                rounded-lg
                px-3 py-2
                text-sm
                text-gray-600
                hover:bg-slate-100
                hover:text-slate-900
                transition
              "
            >
  
              <Icon size={18}/>
  
              <span>
                {item.name}
              </span>
  
            </a>
          );
  
        })}
  
      </nav>
    );
  }