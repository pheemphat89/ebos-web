export interface ProductCost {
    productId: string
    sku: string
    productName: string
  
    // Initial Cost
    materialCost: number
    laborCost: number
    overheadCost: number
  
    // Landed Cost
    freightCost: number
    importDuty: number
    insuranceCost: number
    handlingCost: number
  
    // Selling Cost
    marketingCost: number
    packagingCost: number
    promotionCost: number
  }