import test from 'node:test';
import assert from 'node:assert/strict';
import {featuredMoments,filterMoments,findMoment,iconicMoments,momentPath,momentTeams} from '../lib/legends/moments';
import {directoryFeatured,findDirectoryPlayer} from '../lib/legends/directory';

test('static catalogue has unique, resolvable moment routes and verified-source fields',()=>{
  assert.equal(iconicMoments.length,12);
  const paths=iconicMoments.map(momentPath);
  assert.equal(paths.length,new Set(paths).size);
  for(const moment of iconicMoments){
    assert.equal(findMoment(moment.slug),moment);
    assert.ok(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(moment.slug));
    assert.ok(moment.source.startsWith('https://www.icc-cricket.com/'));
    assert.ok(moment.teams.every(team=>momentTeams.includes(team)));
    if(moment.photo){assert.ok(moment.photoCaption?.startsWith('Archive photograph:'));assert.ok(moment.photo.credit);assert.ok(moment.photo.source.startsWith('https://commons.wikimedia.org/wiki/File:'));}
  }
  assert.equal(findMoment('does-not-exist'),undefined);
});
test('featured moments match the requested gallery and directory filtering is local',()=>{
  assert.deepEqual(featuredMoments.map(m=>m.slug),['desert-storm-1998','six-sixes-2007','kolkata-miracle-2001','ball-of-the-century-1993']);
  assert.equal(filterMoments('all','all').length,12);
  assert.ok(featuredMoments.every(m=>m.photoCaption?.includes('not the')));
  assert.equal(iconicMoments.filter(m=>!!m.photo).length,7);
  assert.ok(filterMoments('Historic match','India').every(m=>m.kind==='Historic match'&&m.teams.includes('India')));
  assert.equal(filterMoments('Individual brilliance','Sri Lanka').length,0);
  assert.deepEqual(directoryFeatured('india').map(p=>p.slug),['kapil-dev','sunil-gavaskar','sachin-tendulkar','rahul-dravid','sourav-ganguly','ms-dhoni']);
  assert.ok(findDirectoryPlayer('india','mithali-raj')?.photo);
});
