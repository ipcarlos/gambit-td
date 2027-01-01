<?php
require $argv[1];
$db=new PDO('sqlite::memory:');
$db->exec('CREATE TABLE state(id TEXT PRIMARY KEY,body TEXT,expires INT); CREATE TABLE ladder(id TEXT PRIMARY KEY,name TEXT,score INT,seen INT)');
$now=1000;
function check($ok,$msg='Bad state') { if(!$ok) throw new Exception($msg); }
function request($op,$me,$params=[]){
    global $now,$r;
    $res=route($params+['op'=>$op,'token'=>str_repeat(dechex($me),64),'rid'=>bin2hex(random_bytes(8)),
        'mode'=>'coop','level'=>1,'map'=>0,'name'=>'Rey '.$me,'avatar'=>'rook',
        'code'=>$r['code']??'','epoch'=>$r['epoch']??0,'wave'=>$r['wave']??1],$now);
    if(isset($res['room']) && $op!=='watch') $r=$res['room'];
    return $res;
}
function stepRoom($duration) {
    global $now;
    while ($duration>0) {
        $now+=min(3,$duration);
        request('sync',0); request('sync',1);
        $duration-=3;
    }
}
request('create',0);
request('join',1);
check(!isset($r['players'][0]['id']) && $r['phase']==='build');
$view=request('watch',2,['code'=>$r['watch']])['room'];
check(!isset($view['code']) && $view['me']===-1);
$a=['x'=>0,'y'=>0,'kind'=>'rook','rid'=>bin2hex(random_bytes(8))];
request('place',0,$a);request('place',0,$a);
check(!empty(request('place',1,$a)['error']));
check($r['players'][0]['gold']===60 && $r['players'][1]['gold']===140);
$id=$r['boards'][0]['towers'][0]['id'];
check(!empty(request('sell',1,['id'=>$id])['error']));
request('place',1,['x'=>1,'y'=>0,'kind'=>'bishop']);
request('offer',0,['id'=>$id,'to'=>$r['boards'][0]['towers'][1]['id']]);
request('accept',1,['id'=>$r['offer']['id']]);
check($r['boards'][0]['towers'][0]['owner']===1);
request('give',0);check($r['players'][1]['gold']===60);
request('ready',0);request('ready',1);
check($r['phase']==='fight');
$now+=1;request('power',0);request('freeze',1);
check($r['boards'][0]['frozen']>0);
$now+=11;request('sync',0);check($r['paused']);
request('sync',1);request('sync',0);check(!$r['paused']);
stepRoom(22);
check($r['wave']===2);
$now+=91;request('sync',0);check($r['phase']==='end');
request('again',0);request('again',1);
check($r['wave']===1 && !$r['boards'][0]['towers']);
request('quick',0,['mode'=>'duel']);
request('quick',1,['mode'=>'duel']);
check(count($r['boards'])===2);
request('attack',1,['index'=>1]);
check(!empty(request('attack',1,['index'=>0])['error']));
request('place',1,['kind'=>'rook','x'=>1,'y'=>7]);
request('ready',0); request('ready',1);stepRoom(24);
check($r['boards'][0]['hp']===7);
request('ready',0);request('ready',1);stepRoom(25);
check($r['phase']==='end' && $r['result']===1);
check(request('profile',1)['profile']['score']>1000);
$c=request('cup',0)['cup']['code'];
foreach ([1,2,3] as $i) request('join',$i,['code'=>$c]);
foreach ([0,2] as $i) {
    $game=request('sync',$i,['code'=>$c])['cup']['games'][$i/2];
    request('join',$i,['code'=>$game['code']]);request('leave',$i);
}
$game=request('sync',1,['code'=>$c])['cup']['games'][2];
request('join',1,['code'=>$game['code']]);request('leave',1);
check(request('sync',3,['code'=>$c])['cup']['games'][2]['winner']===1);
echo "rooms ok\n";

// Late-game fixture. Exercise the real relic schedule, victory, endless and rematch.
request('create',0);
request('join',1);
$room=loadRow($r['code']);
$room['players'][0]['gold']=30000;
$room['players'][1]['gold']=30000;
$room['level']=0;
putRow($room['code'],$room);
foreach ([[0,0],[1,0],[2,0],[3,0],[4,0],[5,0],[6,0],[7,0],[6,1],[7,1],[6,2],[7,2],[6,3],[7,3],[6,4],[7,4],[6,5],[7,5],[0,2],[1,2],[2,2],[3,2],[4,2],[0,3],[0,4],[0,5],[0,6],[0,7],[1,7],[2,7],[3,7],[4,7],[5,7],[6,7],[7,7],[2,4],[3,4],[4,4],[5,4]] as $j=>[$x,$y]) {
    $player=$j%2;
    request('place',$player,['x'=>$x,'y'=>$y,'kind'=>['queen','rook','knight','bishop'][$j%4]]);
    $id=$r['boards'][0]['towers'][$j]['id'];
    for ($k=0;$k<2;$k++) request('upgrade',$player,['id'=>$id]);
}
$turn=0;
for ($wave=1;$wave<=31;$wave++) {
    check($r['wave']===$wave && $r['phase']==='build','Wave '.$wave);
    request('ready',0); request('ready',1);
    stepRoom(25);
    if ($r['phase']==='gift') {
        $gift=$r['boards'][0]['choices'][0];
        check(!empty(request('gift',1-$turn,['gift'=>$gift])['error']));
        request('gift',$turn,['gift'=>$gift]);
        check(in_array($gift,$r['boards'][0]['perks']));
        $turn=1-$turn;
    }
    if ($wave===30) {
        check($r['result']==='won' && count($r['boards'][0]['perks'])===7);
        request('infinite',0);request('infinite',1);
        check($r['wave']===31 && $r['boards'][0]['hp']===20);
    }
}
check($r['wave']===32);
echo "campaign ok\n";
