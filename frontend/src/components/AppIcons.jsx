import safeVaultIcon from '../assets/safe-vault-3d.svg'
import incomeCoinsIcon from '../assets/income-coins-3d.svg'
import spentReceiptIcon from '../assets/spent-receipt-3d.svg'
import liabilityLockIcon from '../assets/liability-lock-3d.svg'
import trashBin3dIcon from '../assets/trash-bin-3d.svg'
import warningBadge3dIcon from '../assets/warning-badge-3d.svg'
import lightbulb3dIcon from '../assets/lightbulb-3d.svg'
import download3dIcon from '../assets/download-3d.svg'

import categoryBillsIcon from '../assets/category-bills.svg'
import categoryEducationIcon from '../assets/category-education.svg'
import categoryHousingIcon from '../assets/category-housing.svg'
import categoryFoodIcon from '../assets/category-food.svg'
import categoryGroceriesIcon from '../assets/category-groceries.svg'
import categoryTransportIcon from '../assets/category-transport.svg'
import categoryShoppingIcon from '../assets/category-shopping.svg'
import categoryEntertainmentIcon from '../assets/category-entertainment.svg'
import categoryHealthIcon from '../assets/category-health.svg'
import categorySavingsIcon from '../assets/category-savings.svg'
import categoryBanknoteIcon from '../assets/category-banknote.svg'
import categoryDefaultIcon from '../assets/category-default.svg'

function SvgAssetIcon({ src, className }) {
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={className}
    />
  )
}

const CATEGORY_ICON_RULES = [
  [/bill|utilit|electric|wifi|water|internet|phone|gas/, categoryBillsIcon],
  [/educat|tuition|school|college|book|course/, categoryEducationIcon],
  [/rent|hous|room|flat|home|apartment/, categoryHousingIcon],
  [/grocer|market|tarkari|ration/, categoryGroceriesIcon],
  [/food|din|restaur|meal|lunch|dinner/, categoryFoodIcon],
  [/transport|car|bike|fuel|bus|travel|taxi/, categoryTransportIcon],
  [/shop|cloth|fashion|apparel/, categoryShoppingIcon],
  [/entertain|mov|cinema|game|hobby/, categoryEntertainmentIcon],
  [/health|medic|doctor|pharmacy|hospital|gym/, categoryHealthIcon],
  [/saving|invest|stock|gold|mutual/, categorySavingsIcon],
  [/salary|freelance|business|income/, categoryBanknoteIcon],
]

export function SafeVaultIcon({ className = 'w-10 h-10' }) {
  return <SvgAssetIcon src={safeVaultIcon} className={className} />
}

export function IncomeCoinsIcon({ className = 'w-10 h-10' }) {
  return <SvgAssetIcon src={incomeCoinsIcon} className={className} />
}

export function SpentReceiptIcon({ className = 'w-10 h-10' }) {
  return <SvgAssetIcon src={spentReceiptIcon} className={className} />
}

export function LiabilityLockIcon({ className = 'w-10 h-10' }) {
  return <SvgAssetIcon src={liabilityLockIcon} className={className} />
}

export function TrashBin3DIcon({ className = 'w-9 h-9' }) {
  return <SvgAssetIcon src={trashBin3dIcon} className={className} />
}

export function WarningBadge3DIcon({ className = 'w-9 h-9' }) {
  return <SvgAssetIcon src={warningBadge3dIcon} className={className} />
}

export function Lightbulb3DIcon({ className = 'w-7 h-7' }) {
  return <SvgAssetIcon src={lightbulb3dIcon} className={className} />
}

export function Download3DIcon({ className = 'w-11 h-11' }) {
  return <SvgAssetIcon src={download3dIcon} className={className} />
}

export function CategoryIcon({ name = '', type = 'expense', className = 'w-10 h-10' }) {
  const n = String(name).toLowerCase()
  const matched = CATEGORY_ICON_RULES.find(([pattern]) => pattern.test(n))
  const src = matched
    ? matched[1]
    : type === 'income'
      ? categoryBanknoteIcon
      : categoryDefaultIcon

  return <SvgAssetIcon src={src} className={className} />
}
