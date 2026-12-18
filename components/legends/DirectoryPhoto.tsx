'use client';
import {useState} from 'react';
import type {DirectoryPlayer} from '../../lib/legends/directory';
import {photoLicenseUrl} from '../../lib/legends/directory';

export function DirectoryPortrait({player,priority=false}:{player:DirectoryPlayer;priority?:boolean}){
  const [failed,setFailed]=useState(false);
  return <div className="legend-directory-portrait">
    {player.photo&&!failed?<img src={player.photo.url} alt={player.name} loading={priority?'eager':'lazy'} decoding="async" referrerPolicy="no-referrer" onError={()=>setFailed(true)}/>:<div className="legend-directory-monogram" aria-hidden="true">{player.name.replace(/^Sir /,'').split(/\s+/).slice(0,2).map(word=>word[0]).join('')}</div>}
  </div>;
}
export function DirectoryPhotoCredit({player}:{player:DirectoryPlayer}){
  const photo=player.photo;if(!photo)return null;
  const licenseUrl=photoLicenseUrl(photo.license);
  const sourceName=photo.source.startsWith('https://commons.wikimedia.org/wiki/File:')?photo.credit+', Wikimedia Commons':photo.credit;
  return <p className="legend-directory-credit"><a href={photo.source} target="_blank" rel="noopener noreferrer">{sourceName}</a> · {licenseUrl?<a href={licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a>:photo.license} · displayed cropped</p>;
}
