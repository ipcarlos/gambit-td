<?php
const SENDS=[[40,'pawn',5],[75,'rider',3],[100,'wall',3],[130,'shade',3],[180,'herald',2],[300,'king',1]];
function restartMatch(&$r,$now): void {
    $duel=$r['mode']==='duel';
    foreach ($r['players'] as &$p) $p=array_merge($p,[
        'gold'=>$duel?220:140,'ready'=>false,'income'=>0,'damage'=>0,'attack'=>null,'used'=>false,'pace'=>2,'again'=>false
    ]);
    $r=array_merge($r,['boards'=>$duel?[board(),board()]:[board()],'wave'=>1,'phase'=>'build',
        'tick'=>$now,'until'=>$duel?$now+60:0,'result'=>null,'turn'=>0,'fx'=>[],'offer'=>null,
        'paused'=>false,'extra'=>0,'epoch'=>$r['epoch']+1,'saved'=>false,'infiniteRecorded'=>false,'reason'=>'']);
}
function startWave(&$r): void {
    $r['phase']='fight'; $r['offer']=null; $r['until']=0;
    $n=$r['wave'];
    $spec=BOOK['rounds'][$r['map']][$n<=90?$n-1:75+($n-91)%15];
    if ($n>90) $spec['hp']=BOOK['rounds'][$r['map']][89]['hp']*pow(($n-30)/60,4);
    $spec['hp']=round($spec['hp']*[0.8,1,1.3][$r['level']]*($r['mode']==='coop'?1.18:1));
    $queue=$spec['queue']; unset($spec['queue']);
    foreach ($r['boards'] as $i=>&$b) {
        $b['queue']=$queue;
        $send=$r['players'][1-$i]['attack'];
        if ($send!==null) {
            [, $enemy,$num]=SENDS[$send];
            array_splice($b['queue'],intdiv(count($queue),2),0,array_fill(0,$num,'+'.$enemy));
        }
        $b['spec']=$spec; $b['count']=count($b['queue']); $b['guard']=false;
        $b['spawnIn']=$b['boost']=$b['ward']=$b['frozen']=0; $b['spell']=true;
        foreach ($b['towers'] as &$t) {
            $t['shots']=$t['cd']=0;
            $t['tally']=['damage'=>0,'hits'=>0,'kills'=>0];
        }
    }
    foreach ($r['players'] as &$p) $p['ready']=$p['used']=false;
    effect($r,-1,'start');
}
function endMatch(&$r,$result,$why): void {
    $r['phase']='end'; $r['until']=0; $r['paused']=false;
    $r['result']=$result; $r['reason']=$why;
    foreach ($r['players'] as &$p) $p['again']=false;
}
function prepare(&$r,$now): void {
    if ($r['wave']===30) $r['result']=null;
    $r['phase']='build'; $r['wave']++; $r['until']=$r['mode']==='duel'?$now+30:0;
    foreach ($r['players'] as &$p) { $p['ready']=false; $p['attack']=null; }
}
function cleared(&$r,$now): void {
    $n=$r['wave'];
    if ($r['mode']==='coop' && $n===30) {endMatch($r,'won','Castillo a salvo'); return;}
    $deck=BOOK['gifts']; shuffle($deck);
    $gift=$r['boards'][0]['spec']['gift'];
    foreach ($r['boards'] as $i=>&$b) {
        $b['frozen']=$b['boost']=$b['ward']=0; $b['spell']=false;
        pay($r,$i,32+min(30,$n)+$r['players'][$i]['income']);
        if ($gift) $b['choices']=array_slice(array_values(array_diff($deck,$b['perks'])),0,3);
    }
    if ($gift) { $r['phase']='gift'; $r['until']=$r['mode']==='duel'?$now+25:0; }
    else prepare($r,$now);
}
function chooseGift(&$r,$i,$gift,$now): void {
    $b=&$r['boards'][$i];
    need(in_array($gift,$b['choices'],true));
    $b['choices']=[]; $b['perks'][]=$gift;
    if ($gift==='coin') pay($r,$i,180);
    if ($gift==='vigor') { pay($r,$i,90); $b['hp']=min(20,$b['hp']+8); }
    stats($b);
    effect($r,$i,'perk');
    foreach ($r['boards'] as $other) if ($other['choices']) return;
    $r['turn']=1-$r['turn'];
    prepare($r,$now);
}
// A room advances only by elapsed server time. Both boards finish a tick before adjudication.
function advance(&$r,$now): void {
    if (!in_array($r['phase'],['fight','build','gift'])) return;
    $seen=array_column($r['players'],'seen');
    $gap=$now-min($seen);
    if ($gap>90) {
        endMatch($r,$r['mode']==='coop'?'lost':($now-max($seen)>90?'draw':(int)($seen[0]<$seen[1])),'Desconexión');
        return;
    }
    if ($gap>9 || $r['paused']) {
        $r['paused']=$gap>9;
        if ($r['until']) $r['until']+=$now-$r['tick'];
        $r['tick']=$now;
        return;
    }
    if ($r['until'] && $now>=$r['until']) {
        if ($r['phase']==='gift') {
            foreach ($r['boards'] as $i=>$b) if ($b['choices']) chooseGift($r,$i,$b['choices'][0],$now);
        } else { startWave($r); $r['tick']=$now; }
    }
    if ($r['phase']!=='fight') { $r['tick']=$now; return; }
    $dt=1/30; $step=$dt/min(array_column($r['players'],'pace'));
    $r['tick']=max($now-9,$r['tick']);
    while ($r['tick']+$step<=$now) {
        $r['tick']+=$step;
        $done=true;
        foreach ($r['boards'] as $i=>&$b) {
            battleStep($r,$i,$b,$dt);
            if ($b['queue'] || $b['units']) $done=false;
        }
        unset($b);
        $hp=array_column($r['boards'],'hp');
        if (min($hp)<=0) {
            endMatch($r,count($hp)===1?'lost':(array_sum($hp)?(int)($hp[0]===0):'draw'),'Castillo derribado');
            return;
        }
        if ($done) { cleared($r,$now); return; }
    }
}
function towerIndex($b,$id): int {
    foreach ($b['towers'] as $k=>$t) if ($t['id']===$id) return $k;
    throw new DomainException('La pieza ya no está');
}
function spend(&$p,$cost): void {
    need($p['gold']>=$cost,'Oro insuficiente');
    $p['gold']-=$cost;
}
function act(&$r,$me,$a,$now): void {
    $coop=$r['mode']==='coop'; $i=$coop?0:$me;
    $op=$a['op']; $p=&$r['players'][$me]; $other=&$r['players'][1-$me];
    $phase=$r['phase']; $build=$phase==='build';
    need($r['epoch']>0);
    need($a['epoch']===$r['epoch'] && $a['wave']===$r['wave'],'La partida ha avanzado');
    if ($op==='leave') {
        $p['left']=true;
        if ($phase!=='end') endMatch($r,$coop?'lost':1-$me,'Retirada');
        return;
    }
    if ($phase==='end') {
        need(!$r['cup'] && !$p['left'] && !$other['left']);
        if ($op==='again') {
            $p['ready']=false; $p['again']=true;
            if ($other['again']) restartMatch($r,$now);
        } elseif ($op==='infinite' && $r['result']==='won') {
            $p['again']=false; $p['ready']=true;
            if ($other['ready']) {
                $r['boards'][0]['hp']=20;
                pay($r,0,85);
                prepare($r,$now);
            }
        } else need(false);
        return;
    }
    need(!$r['paused'],'Esperando la reconexión');
    $b=&$r['boards'][$i];
    if ($op==='gift') {
        need($phase==='gift' && (!$coop || $r['turn']===$me));
        chooseGift($r,$i,$a['gift'],$now);
        return;
    }
    need($build || $phase==='fight');
    $x=$a['x']??null; $y=$a['y']??null;
    if (in_array($op,['place','move','ping'])) {
        need(is_int($x) && is_int($y) && min($x,$y)>=0 && max($x,$y)<8);
        if ($op==='ping') {
            need($coop);
            effect($r,-1,'ping',compact('me','x','y'));
            return;
        }
        need(!in_array(compact('x','y'),BOOK['paths'][$r['map']]),'Deja el camino libre');
        foreach ($b['towers'] as $t) need($t['x']!==$x || $t['y']!==$y,'Casilla ocupada');
    }
    switch ($op) {
        case 'ready':
            need($build);
            $p['ready']=!$p['ready'];
            if ($other['ready'] && $p['ready']) {
                need(!$coop || $b['towers'],'Colocad alguna pieza');
                startWave($r);
            }
            return;
        case 'pace':
            need($coop);
            $p['pace']=$p['pace']%3+1;
            return;
        case 'attack':
            $k=$a['index'];
            need(!$coop && $build && $p['attack']===null && is_int($k) && isset(SENDS[$k]));
            spend($p,SENDS[$k][0]); $p['attack']=$k;
            $p['income']=min(40,$p['income']+2+$k);
            return;
        case 'freeze':
            need(!$build && $b['spell'] && $b['units'],'Espera a que entren enemigos');
            $b['spell']=false; $b['frozen']=in_array('frost',$b['perks'])?5:3;
            effect($r,$i,'freeze'); return;
        case 'power':
            need($coop && !$build && !$p['used']);
            $b[$me?'ward':'boost']=$me?3:6; $p['used']=true;
            effect($r,-1,'power',['me'=>$me]); return;
        case 'give':
            need($coop);
            spend($p,20); $other['gold']+=20;
            effect($r,-1,'give',['me'=>$me]); return;
        case 'place':
            $type=$a['kind']; need(is_string($type) && isset(BOOK['TYPES'][$type]));
            $spent=BOOK['TYPES'][$type]['cost']; spend($p,$spent);
            $id=++$r['serial'];
            $b['towers'][]=compact('x','y','type','id','spent')+['level'=>1,'priority'=>0,'tally'=>['damage'=>0,'hits'=>0,'kills'=>0],'owner'=>$me,'cd'=>0,'shots'=>0];
            effect($r,$i,'place',['source'=>$id]); break;
        case 'reject':
        case 'accept':
            $offer=$r['offer'];
            need($build && $offer && $offer['id']===$a['id']);
            if ($op==='accept') {
                need($offer['me']!==$me);
                foreach ($offer['ids'] as $id) {
                    $j=towerIndex($b,$id);
                    $b['towers'][$j]['owner']=1-$b['towers'][$j]['owner'];
                }
            }
            $r['offer']=null;
            return;
        default:
            $j=towerIndex($b,$a['id']); $t=&$b['towers'][$j];
            need($t['owner']===$me,'Pertenece a tu compañero');
            $id=$t['id'];
            switch ($op) {
                case 'offer':
                    need($coop && $build && !$r['offer']);
                    $to=$b['towers'][towerIndex($b,$a['to'])];
                    need($to['owner']!==$me);
                    $r['offer']=['id'=>++$r['serial'],'me'=>$me,'ids'=>[$id,$to['id']]];
                    return;
                case 'priority': $t['priority']=($t['priority']+1)%4; return;
                case 'move': need($build); $t['x']=$x; $t['y']=$y; effect($r,$i,'place',['source'=>$id]); break;
                case 'upgrade':
                    need($t['level']<3);
                    $cost=(int)round(BOOK['TYPES'][$t['type']]['cost']*($t['level']===1?0.85:1.35)*(in_array('forge',$b['perks'])?0.75:1));
                    spend($p,$cost); $t['level']++; $t['spent']+=$cost;
                    effect($r,$i,'upgrade',['source'=>$id]); break;
                case 'sell': $p['gold']+=(int)floor(0.75*$t['spent']); array_splice($b['towers'],$j,1); break;
                default: need(false);
            }
            $r['offer']=null;
    }
    stats($b);
}
