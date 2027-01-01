<?php
// The book is built from the same maps, waves, enemy stats and pair rules as solo.
function board(): array {
    return ['hp'=>20,'kills'=>0,'escaped'=>0,'towers'=>[],'units'=>[],'queue'=>[],
        'perks'=>[],'choices'=>[],'spell'=>false,'frozen'=>0,'count'=>0,'boost'=>0,'ward'=>0];
}
function need($ok, string $msg='Acción no disponible'): void {
    if (!$ok) throw new DomainException($msg);
}
function effect(&$r,$side,$kind,$data=[]): void {
    $r['fx'][]=['num'=>++$r['serial'],'side'=>$side,'type'=>$kind]+$data;
    if(count($r['fx'])>100) $r['fx']=array_slice($r['fx'],-80);
}
function pay(&$r,$side,$gold): void {
    if($r['mode']==='coop') {
        // Alternate the odd coin so neither seat has a permanent economic lead.
        $extra=$r['extra']??0;
        $r['players'][$extra]['gold']+=intdiv($gold+1,2);
        $r['players'][1-$extra]['gold']+=intdiv($gold,2);
        if ($gold%2) $r['extra']=1-$extra;
    } else $r['players'][$side]['gold']+=$gold;
}
function stats(&$b): void {
    foreach ($b['towers'] as &$t) {
        $links=[];
        foreach ($b['towers'] as $other) {
            if ($other['type']===$t['type'] || max(abs($t['x']-$other['x']),abs($t['y']-$other['y']))!==1) continue;
            foreach(BOOK['PAIRS'] as $k=>$pair)
                if(in_array($t['type'],$pair['pair']) && in_array($other['type'],$pair['pair'])) $links[$k]=true;
        }
        $t['links']=$links;
        $spec=BOOK['TYPES'][$t['type']];
        $t['damage']=round($spec['damage']*[1,1.82,3.15][$t['level']-1]*(isset($links['power'])?1.25:1)
            *(in_array('steel',$b['perks'])?1.15:1)*($links && in_array('bond',$b['perks'])?1.18:1));
        $t['delay']=$spec['delay']/(isset($links['haste'])?1.25:1)/(in_array('wind',$b['perks'])?1.15:1);
    }
}
function strike(&$r,$i,&$b,&$t,&$e,$secondary): void {
    $foe=BOOK['FOES'][$e['type']];
    $boss=!empty($foe['boss']);
    $links=$t['links'];
    $perks=$b['perks'];
    $crit=isset($links['crit']) && $t['shots']%3===0;
    $damage=(int)round($t['damage']*($secondary && $t['type']==='rook'?0.58:1)
        *(isset($links['siege'],$foe['armor'])?1.45:1-($foe['armor']??0))
        *($e['mark']>0?1.3:1)*($crit?2:1)*($b['boost']>0?1.45:1)
        *($boss && in_array('aim',$perks)?1.35:1)*($e['shielded']?0.76:1)
        *(in_array('spear',$perks) && $e['hp']>=0.8*$e['max']?1.35:1)
        *(in_array('flame',$perks) && $e['hp']<0.25*$e['max']?1.45:1));
    $r['players'][$t['owner']]['damage']+=min($e['hp'],$damage);
    $t['tally']['damage']+=min($e['hp'],$damage);
    $t['tally']['hits']++;
    if ($e['hp']<=$damage) $t['tally']['kills']++;
    $e['hp']-=$damage;
    if ($e['type']!=='shade') {
        $ice=isset($links['ice']);
        if ($ice || $t['type']==='bishop') {
            $e['rate']=min($e['rate'],1-($ice?0.55:0.35)*($boss?0.45:1));
            $e['slow']=max($e['slow'],$ice?2:1.6);
        }
        if ($t['type']==='knight' && $e['stun']<=-0.5) $e['stun']=$boss?0.1:0.38;
    }
    if (isset($links['mark'])) $e['mark']=2;
    $ref=['target'=>$e['id'],'kind'=>$e['type'],'d'=>round($e['d'],3)];
    effect($r,$i,'hit',$ref+['source'=>$t['id'],'damage'=>$damage,'critical'=>$crit]);
    if ($e['hp']<=0) {
        $reward=$e['sent']?0:$foe['gold']+(in_array('tax',$perks)?2:0);
        pay($r,$i,$reward);
        $b['kills']++;
        effect($r,$i,'kill',$ref+['reward'=>$reward]);
    }
}
function shoot(&$r,$i,&$b,&$t): void {
    $pool=[];
    foreach ($b['units'] as $j=>$e) {
        if ($e['hp']<=0 || $e['cx']<0 || $e['cy']<0 || $e['cx']>7 || $e['cy']>7) continue;
        $x=$e['cx']-$t['x']; $y=$e['cy']-$t['y'];
        $line=!$x || !$y; $diag=abs($x)===abs($y);
        if (!match ($t['type']) {
            'rook'=>$line, 'bishop'=>$diag, 'queen'=>$line || $diag, 'knight'=>abs($x*$y)===2
        }) continue;
        $foe=BOOK['FOES'][$e['type']];
        $score=match ($t['priority']) {
            1=>$e['hp'],2=>$e['speed']*($e['dash']>0?2.45:1),
            3=>isset($foe['support'])?2:(isset($foe['boss'])?1:0),default=>$e['d']
        };
        $pool[]=[$score,$e['d'],$j,($x<=>0)*3+($y<=>0)];
    }
    if (!$pool) return;
    rsort($pool);
    $t['cd']=$t['delay']; $t['shots']++;
    $dirs=[]; $count=0;
    foreach ($pool as [,, $j,$dir]) {
        if ($count && isset($dirs[$dir])!==($t['type']==='rook')) continue;
        strike($r,$i,$b,$t,$b['units'][$j],$count>0);
        $dirs[$dir]=true;
        if (++$count>=3 || !in_array($t['type'],['rook','queen'])) break;
    }
}
function battleStep(&$r,$i,&$b,$dt): void {
    $path=BOOK['paths'][$r['map']];
    $spec=$b['spec'];
    foreach (['frozen','boost','ward'] as $field) $b[$field]=max(0,$b[$field]-$dt);
    if (!$b['frozen'] && $b['queue'] && ($b['spawnIn']-=$dt)<=0) {
        $token=array_shift($b['queue']);
        $type=ltrim($token,'+');
        $foe=BOOK['FOES'][$type]; $boss=isset($foe['boss']);
        $hp=round($spec['hp']*$foe['hp']*($boss?$spec['bossFactor']:1));
        $id=++$r['serial'];
        $b['units'][]=['id'=>$id,'type'=>$type,'hp'=>$hp,'max'=>$hp,'speed'=>$foe['speed']*$spec['march'],
            'd'=>-0.57,'sent'=>$token!==$type,'slow'=>0,'stun'=>-1,'rate'=>1,'mark'=>0,'strides'=>0,'dash'=>0,'warning'=>0];
        $b['spawnIn']=($boss?$spec['royalGap']:$spec['gap'])+(count($b['queue'])%6===0?0.45:0);
        effect($r,$i,'spawn',['target'=>$id,'kind'=>$type,'d'=>-0.57]);
    }
    $guards=[];
    foreach ($b['units'] as &$e) {
        foreach (['slow','stun','mark'] as $k) $e[$k]-=$dt;
        if ($e['slow']<=0) $e['rate']=1;
        $e['shielded']=false;
        if (!$b['frozen'] && $e['stun']<=0) {
            if ($e['type']==='empress') {
                if ($e['warning']>0) {
                    $e['warning']=max(0,$e['warning']-$dt);
                    if (!$e['warning']) $e['dash']=1.35;
                } elseif ($e['dash']>0) $e['dash']=max(0,$e['dash']-$dt);
                elseif ($e['strides']<2 && $e['hp']/$e['max']<=(2-$e['strides'])/3) {
                    $e['strides']++; $e['warning']=0.72;
                }
            }
            $e['d']+=$dt*$e['speed']*$e['rate']*($e['dash']>0?2.45:1);
        }
        $d=$e['d'];
        if ($d>=count($path)-0.44) {
            $blocked=!$b['guard'] && in_array('guard',$b['perks']);
            $foe=BOOK['FOES'][$e['type']];
            $loss=isset($foe['boss']) && $r['wave']>=30?($r['wave']===30?10:8):$foe['loss'];
            $loss=$b['ward']>0?0:max(0,$loss-($blocked?2:0));
            if ($blocked) $b['guard']=true;
            $b['hp']=max(0,$b['hp']-$loss);
            $e['hp']=0; $b['escaped']++;
            effect($r,$i,'leak',['target'=>$e['id'],'kind'=>$e['type'],'d'=>$d,'loss'=>$loss,'blocked'=>$blocked||!$loss]);
            continue;
        }
        if ($e['type']==='herald' && !$b['frozen'] && $e['stun']<=0) $guards[]=$d;
        $k=max(0,min((int)$d,count($path)-2));
        foreach (['x','y'] as $c) $e['c'.$c]=round($path[$k][$c]+($path[$k+1][$c]-$path[$k][$c])*($d-$k));
    }
    unset($e);
    foreach ($guards as $d) foreach ($b['units'] as &$u)
        if ($u['type']!=='herald' && abs($u['d']-$d)<1.9) $u['shielded']=true;
    foreach ($b['towers'] as &$t) if (($t['cd']-=$dt)<=0) shoot($r,$i,$b,$t);
    $b['units']=array_values(array_filter($b['units'],fn($e)=>$e['hp']>0));
}
