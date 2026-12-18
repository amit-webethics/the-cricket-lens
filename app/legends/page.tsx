import type {Metadata} from 'next';
import {absoluteUrl} from '../../lib/seo';
import LegendDirectory from '../../components/legends/LegendDirectory';

export const metadata:Metadata={
  title:'Cricket Legends',description:'Explore an editorial directory of the extraordinary cricketers of India and the world, grouped by era and country.',
  alternates:{canonical:absoluteUrl('/legends/')},
};
export default function Legends(){return <LegendDirectory/>;}
