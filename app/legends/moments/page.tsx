import type {Metadata} from 'next';
import {absoluteUrl} from '../../../lib/seo';
import MomentDirectory from '../../../components/legends/MomentDirectory';
export const metadata:Metadata={title:'Iconic Moments in Cricket',description:'Historic cricket matches, unforgettable innings and great sporting moments from India and around the world.',alternates:{canonical:absoluteUrl('/legends/moments/')}};
export default function IconicMomentsPage(){return <MomentDirectory/>;}
