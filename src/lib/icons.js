import {
  BedDouble,
  Briefcase,
  Building2,
  Factory,
  FlaskConical,
  Headset,
  Hospital,
  LayoutGrid,
  Package,
  School,
  ShieldCheck,
  Store,
  Truck,
  Utensils,
  Wallet,
} from 'lucide-react'

// Icon keys are stored in the database; these maps turn them into Lucide icons.
export const industryIcons = {
  building: Building2,
  hotel: BedDouble,
  hospital: Hospital,
  utensils: Utensils,
  briefcase: Briefcase,
  factory: Factory,
  package: Package,
  flask: FlaskConical,
  store: Store,
  school: School,
}

export const benefitIcons = {
  shield: ShieldCheck,
  wallet: Wallet,
  headset: Headset,
  truck: Truck,
  grid: LayoutGrid,
  briefcase: Briefcase,
}

export const industryIconKeys = Object.keys(industryIcons)
