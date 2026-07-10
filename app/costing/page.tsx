import {
    calculateInitialCost,
    calculateLandedCost,
    calculateTotalCost
    }
    from "@/features/costing/calculations/cost-engine"
    
    
    import {
    sampleProduct
    }
    from "@/features/costing/services/sample-data"
    
    
    
    export default function CostingPage(){
    
    
    const initial =
    calculateInitialCost(sampleProduct)
    
    
    const landed =
    calculateLandedCost(sampleProduct)
    
    
    const total =
    calculateTotalCost(sampleProduct)
    
    
    
    return (
    
    <div>
    
    <h1>
    Smart Costing
    </h1>
    
    
    <p>
    Initial Cost:
    {initial}
    </p>
    
    
    <p>
    Landed Cost:
    {landed}
    </p>
    
    
    <p>
    Total Cost:
    {total}
    </p>
    
    
    </div>
    
    )
    
    }