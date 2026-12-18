import test from 'node:test';
import assert from 'node:assert/strict';
import {allDirectoryPlayers,directoryFeatured,directoryGroups,directoryPath,findDirectoryPlayer,photoLicenseUrl} from '../lib/legends/directory';

test('directory has unique resolvable player paths grouped by India era and international team',()=>{
  const paths=allDirectoryPlayers.map(directoryPath);
  assert.equal(paths.length,new Set(paths).size);
  assert.ok(directoryGroups.india.length>=5);
  assert.ok(directoryGroups.world.length>=10);
  for(const player of allDirectoryPlayers){
    assert.ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(player.slug));
    assert.equal(findDirectoryPlayer(player.collection,player.slug),player);
  }
  assert.equal(findDirectoryPlayer('world','salim-durani'),undefined);
});
test('featured gallery contains 6 credited portraits per collection',()=>{
 for(const collection of ['india','world'] as const){
  const players=directoryFeatured(collection);
  assert.equal(players.length,6);
  for(const player of players){
    assert.ok(player.photo?.url.startsWith('https://'));
    assert.ok(player.photo?.source.startsWith('https://'));
    assert.ok(player.photo?.credit);
    if(player.photo!.license==='Permission confirmed by site owner'){
      assert.equal(player.slug,'kapil-dev');
      assert.equal(player.photo!.source,'https://www.kapil.dev/');
      assert.equal(photoLicenseUrl(player.photo!.license),undefined);
    }else{
      assert.ok(player.photo!.source.startsWith('https://commons.wikimedia.org/wiki/File:'));
      assert.ok(photoLicenseUrl(player.photo!.license)?.startsWith('https://creativecommons.org/'));
    }
  }
 }
});

test('Kapil Dev uses the owner-approved archival portrait, not a Creative Commons claim',()=>{
 const photo=findDirectoryPlayer('india','kapil-dev')?.photo;
 assert.equal(photo?.url,'https://images.ctfassets.net/5sz4rsjuw8ny/5lafV5yKvBR2P1C5iWBUNr/b3975223016c06ac1dd4e38fbe1e5ef7/kapildev.jpeg');
 assert.equal(photo?.credit,'Photo source: kapil.dev');
 assert.equal(photo?.license,'Permission confirmed by site owner');
});
