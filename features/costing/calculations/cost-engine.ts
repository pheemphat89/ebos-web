import { ProductCost } from "../types/costing"


export function calculateInitialCost(
  product: ProductCost
) {

  return (
    product.materialCost +
    product.laborCost +
    product.overheadCost
  )

}


export function calculateLandedCost(
  product: ProductCost
) {

  const initialCost =
    calculateInitialCost(product)

  return (
    initialCost +
    product.freightCost +
    product.importDuty +
    product.insuranceCost +
    product.handlingCost
  )

}


export function calculateTotalCost(
  product: ProductCost
) {

  const landedCost =
    calculateLandedCost(product)

  return (
    landedCost +
    product.marketingCost +
    product.packagingCost +
    product.promotionCost
  )

}