'use client';
import {useState} from 'react';
import type {CricketMoment} from '../../lib/legends/moments';
import {photoLicenseUrl} from '../../lib/legends/directory';

export function MomentVisual({moment}:{moment:CricketMoment}){
  const [failed,setFailed]=useState(false);
  return <div className="legend-moment-visual">
    {moment.photo&&!failed?<img src={moment.photo.url} alt={moment.photoCaption||moment.subject} loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<div className="legend-moment-art"><span className="legend-moment-art-label">{moment.venue} · {moment.year}</span><strong>{moment.stat}</strong><span>{moment.statLabel}</span></div>}
  </div>;
}
export function MomentCredit({moment}:{moment:CricketMoment}){
  const photo=moment.photo;if(!photo)return null;
  const licenseUrl=photoLicenseUrl(photo.license);
  const sourceName=photo.source.startsWith('https://commons.wikimedia.org/wiki/File:')?photo.credit+', Wikimedia Commons':photo.credit;
  return <p className="legend-moment-credit">{moment.photoCaption} <a href={photo.source} target="_blank" rel="noopener noreferrer">{sourceName}</a> · {licenseUrl?<a href={licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a>:photo.license} · displayed cropped.</p>;
}
