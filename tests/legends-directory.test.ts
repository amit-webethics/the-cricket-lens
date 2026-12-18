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
    assert.ok(player.photo?.source.startsWith('https://commons.wikimedia.org/wiki/File:'));
    assert.ok(player.photo?.credit);
    assert.ok(photoLicenseUrl(player.photo!.license).startsWith('https://creativecommons.org/licenses/'));
  }
 }
});
