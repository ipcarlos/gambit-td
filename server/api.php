<?php
// One write transaction serializes competing purchases, joins and match results.
// Guest keys and the spectator capability never travel in public player state.
function sql($query,...$args) {
    global $db;
    $s=$db->prepare($query);
    $s->execute($args);
    return $s;
}
function loadRow($key) {
    $data=sql('SELECT body FROM state WHERE id=?',$key)->fetchColumn();
    return $data?json_decode($data,true):null;
}
function putRow($key,$data,$ttl=86400) {
    sql('INSERT OR REPLACE INTO state(id,body,expires) VALUES (?,?,?)',$key,json_encode($data,JSON_THROW_ON_ERROR),time()+$ttl);
}
function ticket() {
    do {
        $code='';
        for ($j=0;$j<6;$j++) $code.='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[random_int(0,31)];
    } while (loadRow($code));
    return $code;
}
function profile($id) {
    return loadRow('user'.$id)??['score'=>1000,'won'=>0,'played'=>0,'record'=>0,'history'=>[]];
}
function newPlayer($a,$id,$now) {
    $name=trim($a['name']);
    need(preg_match('/^[\pL\pN _-]{1,16}$/uD',$name) && isset(BOOK['TYPES'][$a['avatar']]),'Revisa tu nombre y pieza');
    $stats=profile($id);
    return ['id'=>$id,'name'=>$name,'avatar'=>$a['avatar'],'seen'=>$now,'left'=>false,'rank'=>min(3,1+intdiv($stats['won'],3))];
}
function makeRoom($p,$mode,$map,$level,$cup=null) {
    $code=ticket(); $watch=bin2hex(random_bytes(12));
    putRow('view'.$watch,$code,86400);
    return compact('mode','map','level','code','watch','cup')+['players'=>[$p],'phase'=>'wait','epoch'=>0,
        'serial'=>0,'fx'=>[],'wave'=>1,'boards'=>[],'until'=>0,'queue'=>null,'requests'=>[]];
}
function pairCup(&$cup,$members,$now) {
    $r=makeRoom($members[0],'duel',$cup['map'],$cup['level'],$cup['code']);
    $r['players']=$members;
    foreach ($r['players'] as &$p) $p['seen']=$now;
    restartMatch($r,$now);
    putRow($r['code'],$r);
    $cup['games'][]=['players'=>array_column($members,'name'),'ids'=>array_column($members,'id'),'code'=>$r['code'],'winner'=>null,'watch'=>$r['watch']];
}
function recordResult(&$r,$now) {
    if ($r['phase']!=='end' || count($r['players'])<2) return;
    if ($r['saved']) {
        if ($r['wave']>30 && empty($r['infiniteRecorded'])) {
            foreach ($r['players'] as $p) {
                $s=profile($p['id']);
                $s['record']=max($s['record'],$r['wave']-1);
                putRow('user'.$p['id'],$s,31536000);
            }
            $r['infiniteRecorded']=true;
        }
        return;
    }
    $r['saved']=true;
    $duel=$r['mode']==='duel';
    $result=$r['result'];
    $ranked=$duel && ($r['wave']>1 || array_sum(array_column($r['players'],'damage'))>0);
    $stats=array_map(fn($p)=>profile($p['id']),$r['players']);
    foreach ($r['players'] as $i=>$p) {
        $s=$stats[$i]; $win=$result==='won'||$result===$i;
        $s['played']++; $s['won']+=(int)$win;
        $s['record']=max($s['record'],$r['wave']-($result==='won'?0:1));
        if ($ranked) {
            $expected=1/(1+pow(10,($stats[1-$i]['score']-$s['score'])/400));
            $s['score']+=round(24*(($win?1:($result==='draw'?0.5:0))-$expected));
        }
        array_unshift($s['history'],['mode'=>$r['mode'],'name'=>$r['players'][1-$i]['name'],'wave'=>$r['wave'],
            'outcome'=>$win?'Victoria':($result==='draw'?'Empate':'Derrota')]);
        $s['history']=array_slice($s['history'],0,10);
        $s['avatar']=$p['avatar']; $s['name']=$p['name'];
        $id=$p['id'];
        putRow('user'.$id,$s,31536000);
        if ($ranked) sql('INSERT OR REPLACE INTO ladder VALUES (?,?,?,?)',$id,$p['name'],$s['score'],time());
    }
    if ($r['cup'] && ($cup=loadRow($r['cup']))) {
        foreach ($cup['games'] as $j=>$g) if ($g['code']===$r['code']) {
            if ($result==='draw') {
                $winner=$r['players'][1]['damage']>$r['players'][0]['damage']?1:0;
                $r['reason'].=' · Pasa '.$r['players'][$winner]['name'].' por daño o posición inicial';
            } else $winner=$result;
            $cup['games'][$j]['winner']=$winner;
        }
        putRow($cup['code'],$cup);
    }
}
function cupView($cup,$id,$now) {
    foreach ($cup['games'] as $g) if ($g['winner']===null && ($r=loadRow($g['code']))) {
        advance($r,$now);
        recordResult($r,$now);
        putRow($r['code'],$r);
    }
    $cup=loadRow($cup['code']);
    if (count($cup['games'])===2 && !in_array(null,array_column($cup['games'],'winner'),true)) {
        $final=[];
        foreach ($cup['games'] as $g) $final[]=$cup['players'][array_search($g['ids'][$g['winner']],array_column($cup['players'],'id'),true)];
        pairCup($cup,$final,$now);
        putRow($cup['code'],$cup);
    }
    foreach ($cup['games'] as &$g) {
        if (!in_array($id,$g['ids'],true)) unset($g['code']);
        unset($g['ids']);
    }
    $cup['players']=array_column($cup['players'],'name');
    return ['cup'=>$cup];
}
function snapshot($r,$me,$since,$now) {
    foreach ($r['players'] as &$p) {
        $p['away']=max(0,floor($now-$p['seen']));
        unset($p['id'],$p['seen']);
    }
    $r['me']=$me;
    // The client cannot infer the opponent's pending relic selection.
    if ($r['mode']==='duel' && $me>=0 && isset($r['boards'][1-$me])) $r['boards'][1-$me]['choices']=[];
    $r['seconds']=max(0,ceil($r['until']-$now));
    $r['fx']=array_values(array_filter($r['fx'],fn($e)=>$e['num']>$since));
    foreach ($r['boards'] as &$b) {
        unset($b['spec']);
        foreach ($b['towers'] as &$t) unset($t['links'],$t['delay'],$t['damage'],$t['cd']);
        foreach ($b['units'] as &$e) foreach ($e as &$v) if (is_float($v)) $v=round($v,4);
    }
    unset($r['requests'],$r['tick'],$r['until']);
    if ($me<0) unset($r['code'],$r['cup']);
    return ['room'=>$r];
}
function route($a,$now) {
    $op=$a['op']??'';
    $key=$a['token']??'';
    need(is_string($key) && preg_match('/^[a-f0-9]{64}$/D',$key),'Identidad no válida');
    $id=hash('sha256',$key);
    if ($op==='profile') return ['profile'=>profile($id),'ladder'=>sql('SELECT name,score FROM ladder ORDER BY score DESC LIMIT 10')->fetchAll(PDO::FETCH_ASSOC)];
    $code=$a['code']??'';
    need(is_string($code));
    $watch=$op==='watch';
    if ($watch) $code=loadRow('view'.$code)??'';
    if (in_array($op,['create','quick','cup'],true)) {
        $p=newPlayer($a,$id,$now);
        $mode=$a['mode']; $map=$a['map']; $level=$a['level'];
        need(in_array($mode,['coop','duel'],true) && is_int($map) && isset(BOOK['paths'][$map]) && in_array($level,[0,1,2],true));
        $request=$a['rid'];
        need(is_string($request)&&preg_match('/^[a-f0-9]{16}$/D',$request));
        $cache='new'.$id.$request;
        $queue='queue'.$mode.$map.$level;
        if ($previous=loadRow($cache)) $code=$previous;
        elseif ($op==='cup') {
            $code=ticket();
            putRow($code,compact('code','map','level')+['phase'=>'cup','players'=>[$p],'games'=>[]]);
        } elseif ($op==='quick' && ($q=loadRow($queue)) && ($match=loadRow($q)) && $match['phase']==='wait' && $now-$match['players'][0]['seen']<7) {
            $code=$q;
        } else {
            $r=makeRoom($p,$mode,$map,$level);
            $code=$r['code'];
            if ($op==='quick') {
                $r['queue']=true; putRow($queue,$code,1200);
            }
            putRow($code,$r,1200);
        }
        putRow($cache,$code,120);
        $op='join';
    }
    need(preg_match('/^[A-Z2-9]{6}$/D',$code) && ($r=loadRow($code)),'Sala no encontrada o caducada');
    if ($watch) need(hash_equals($r['watch']??'', $a['code']),'Invitación caducada');
    $me=$watch?false:array_search($id,array_column($r['players'],'id'),true);
    if ($op==='join' && $me===false) {
        need(($r['phase']==='cup' && count($r['players'])<4) || $r['phase']==='wait','La sala está completa');
        $me=count($r['players']);
        $r['players'][]=newPlayer($a,$id,$now);
        if ($r['phase']==='cup') {
            if ($me===3) foreach ([0,2] as $i) pairCup($r,array_slice($r['players'],$i,2),$now);
            putRow($code,$r);
        } else restartMatch($r,$now);
    }
    need($watch || $me!==false,'No tienes plaza en esta sala');
    if ($r['phase']==='cup') {
        if ($op==='leave' && !$r['games']) {
            array_splice($r['players'],$me,1);
            if ($r['players']) putRow($code,$r);
            else sql('DELETE FROM state WHERE id=?',$code);
            return ['closed'=>true];
        }
        return cupView($r,$id,$now);
    }
    if ($r['phase']==='wait' && $op==='leave') {
        sql('DELETE FROM state WHERE id=?',$code);
        return ['closed'=>true];
    }
    advance($r,$now);
    recordResult($r,$now);
    if (!$watch) $r['players'][$me]['seen']=$now;
    $error=null;
    if (!in_array($op,['sync','watch','join'],true)) {
        $rid=$a['rid']??'';
        need(is_string($rid) && preg_match('/^[a-f0-9]{16}$/D',$rid));
        $uid=$me.$rid;
        if (!in_array($uid,$r['requests'],true)) {
            $copy=$r;
            try {
                act($copy,$me,$a,$now);
                $r=$copy;
                recordResult($r,$now);
            } catch (DomainException $e) { $error=$e->getMessage(); }
            $r['requests']=array_slice([...$r['requests'],$uid],-80);
        }
    }
    putRow($code,$r,$r['phase']==='wait'?1200:86400);
    return snapshot($r,$watch?-1:$me,(int)($a['since']??0),$now)+['error'=>$error];
}
function serve(): void {
    global $db;
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    $origin=$_SERVER['HTTP_ORIGIN']??'';
    $dev=PHP_SAPI==='cli-server';
    if ($origin && !in_array($origin,['https://carlosizquierdo.es','https://www.carlosizquierdo.es','https://ipcarlos.github.io','https://gambito-defensa-real.jocundpumpkin2048.chatgpt.site'],true)
        && !($dev && preg_match('~^http://(localhost|127\.0\.0\.1):\d+$~D',$origin))) {
        http_response_code(403); return;
    }
    if ($origin) header('Access-Control-Allow-Origin: '.$origin);
    if ($_SERVER['REQUEST_METHOD']!=='POST') { echo '{"protocol":1}'; return; }
    try {
        $a=json_decode(file_get_contents('php://input',false,null,0,2049),true,5);
        need(is_array($a) && ($_SERVER['CONTENT_LENGTH']??0)<=2048);
        $dir=dirname(__DIR__,2).'/.gambit-net';
        umask(0077);
        if (!is_dir($dir)) mkdir($dir,0700);
        $db=new PDO('sqlite:'.$dir.'/arena.sqlite',null,null,[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
        $db->exec('PRAGMA busy_timeout=3500');
        $db->exec('CREATE TABLE IF NOT EXISTS state (id TEXT PRIMARY KEY,body TEXT,expires INT);
            CREATE INDEX IF NOT EXISTS expiry ON state(expires);
            CREATE TABLE IF NOT EXISTS ladder (id TEXT PRIMARY KEY,name TEXT,score INT,seen INT)');
        $db->exec('BEGIN IMMEDIATE');
        sql('DELETE FROM state WHERE expires<?',time());
        if (random_int(1,500)===1) sql('DELETE FROM ladder WHERE seen<?',time()-31536000);
        $limit='ip'.hash('sha256',$_SERVER['REMOTE_ADDR']).intdiv(time(),10);
        $hits=(loadRow($limit)??0)+(in_array($a['op']??'',['quick','cup','create'])?14:1);
        need($hits<350,'Demasiadas peticiones. Espera unos segundos');
        putRow($limit,$hits,11);
        $out=route($a,microtime(true));
        $db->exec('COMMIT');
        echo json_encode($out,JSON_THROW_ON_ERROR);
    } catch (Throwable $e) {
        if (isset($db)) {
            try { $db->exec('ROLLBACK'); } catch (Throwable) {}
        }
        if ($e instanceof PDOException) http_response_code(503);
        echo json_encode(['error'=>$e instanceof DomainException?$e->getMessage():'Servicio no disponible']);
    }
}
if (PHP_SAPI!=='cli') serve();
