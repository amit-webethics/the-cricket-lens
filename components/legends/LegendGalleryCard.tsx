import Link from 'next/link';
import {directoryPath,type DirectoryPlayer} from '../../lib/legends/directory';
import {DirectoryPortrait,DirectoryPhotoCredit} from './DirectoryPhoto';

export default function LegendGalleryCard({player,priority=false}:{player:DirectoryPlayer;priority?:boolean}){
  return <article className="legend-gallery-card">
    <Link className="legend-gallery-link" href={directoryPath(player)} prefetch={false} aria-label={player.name+' — explore profile'}>
      <DirectoryPortrait player={player} priority={priority}/>
      <div className="legend-gallery-caption">
        <span className="legend-gallery-country">{player.collection==='world'?player.group:'India'}</span>
        <h3>{player.name}</h3>
        {player.subtitle&&<p>{player.subtitle}</p>}
      </div>
    </Link>
    <DirectoryPhotoCredit player={player}/>
  </article>;
}
