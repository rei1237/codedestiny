"use client";

import dynamic from "next/dynamic";
import {useCoinGate} from "@/app/hooks/useCoinGate";
import {PriceBadge} from "@/app/components/PriceBadge";
import CraftedProductDisclosure from "@/app/components/CraftedProductDisclosure";

const StonehengeRune = dynamic(() => import("../../../StonehengeRune"));

export default function RuneRouteClient() {
  const {ensurePaidAccess,isPaying}=useCoinGate();
  return <StonehengeRune ensurePaidAccess={ensurePaidAccess} isPaying={isPaying}
    priceLabel={(key:string)=><PriceBadge featureKey={key} className="sr-rune-price" />}
    renderDisclosure={(key:string)=><CraftedProductDisclosure featureKey={key}/>}/>;
}
