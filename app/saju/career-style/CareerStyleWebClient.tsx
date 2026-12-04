"use client";
import {runPaidAccessGate} from '@/app/_lib/billing-client';
import CareerStyleClient from './CareerStyleClient';

export default function CareerStyleWebClient(){
 return <CareerStyleClient purchaseBundle={runPaidAccessGate}/>;
}
