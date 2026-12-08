import {createContext,useContext} from 'react';
import {useSearchParams} from 'react-router-dom';
import {chooseTrip} from '../services/tripSelection.mjs';
export const Context=createContext(null);
export function useActiveTrip(){return useContext(Context)||{id:'',select:()=>{}};}
export function useTripChoice(rows){const [params,setParams]=useSearchParams(),active=useActiveTrip(),trip=chooseTrip(rows||[],params.get('tripId'),active.id);return {trip,choose:id=>{active.select(id);const p=new URLSearchParams(params);p.set('tripId',id);p.delete('date');p.delete('target');setParams(p);}};}
