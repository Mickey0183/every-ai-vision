/* Original Seoul Rush social gameplay. All statistics are fictional game state. */
export const SCENES={
 company:{visitor:'취업 준비생 서연',role:'지원자',small:'저도 오늘 면접이에요. 긴장되네요.',favor:'면접 접수 창구가 어디인지 모르겠어요. 대신 안내를 부탁해도 될까요?',staff:'어서 오세요. 어떤 일로 오셨나요?',question:'지원하려는 일에서 가장 중요하다고 생각하는 것은?',answer:['맡은 일을 책임감 있게 끝내겠습니다.','경험이 부족하지만 배우고 싶습니다.','일단 돈부터 많이 받고 싶습니다.'],response:['좋습니다. 책임감은 중요한 역량이죠.','배우려는 태도도 좋습니다.','급여는 중요하지만 업무 조건도 함께 살펴보세요.']},
 shop:{visitor:'쇼핑객 민준',role:'손님',small:'오늘은 새 옷을 구경하러 왔어요.',favor:'피팅룸 이용 방법을 안내 직원에게 물어봐 주실래요?',staff:'어서 오세요. 어떤 스타일을 찾으세요?',question:'오늘 어떤 옷을 찾으세요?',answer:['면접에 어울리는 옷이요.','편하게 입을 옷이요.','가장 비싼 옷만 보여 주세요.'],response:['단정한 정장부터 살펴보세요.','데일리룩이 잘 어울릴 것 같아요.','예산도 확인하면서 골라 보세요.']},
 burger:{visitor:'손님 유나',role:'손님',small:'이 카페는 처음 와 봤어요.',favor:'매니저에게 자리 안내를 부탁해 주실래요?',staff:'어서 오세요! 주문을 도와드릴까요?',question:'어떤 식사를 원하세요?',answer:['든든한 한 끼요.','커피와 디저트요.','메뉴 추천 부탁해요.'],response:['식사 메뉴를 안내할게요.','디저트 메뉴를 볼까요?','좋아요, 메뉴를 함께 살펴보죠.']},
 school:{visitor:'수강생 도윤',role:'학생',small:'AI 자격증 공부 중이에요.',favor:'수업 접수 장소를 교수님께 물어봐 주실래요?',staff:'반갑습니다. 무엇을 배우고 싶나요?',question:'앞으로 어떤 목표가 있나요?',answer:['취업에 필요한 기술을 배우고 싶어요.','학위를 취득하고 싶어요.','아직 잘 모르겠습니다.'],response:['기초 과정부터 차근차근 시작해요.','학위 과정도 준비되어 있어요.','수강 목록을 보고 결정해도 됩니다.']},
 realty:{visitor:'예비 세입자 하린',role:'방문객',small:'월세 부담이 적은 집을 찾고 있어요.',favor:'매물 상담 순서를 직원에게 확인해 주실래요?',staff:'어서 오세요. 어떤 집을 찾으시나요?',question:'집을 고를 때 가장 중요한 건 뭔가요?',answer:['교통과 월세예요.','전망과 생활 편의성이요.','예산부터 확인하고 싶어요.'],response:['역세권 매물을 살펴볼까요?','한강뷰와 주상복합도 있습니다.','좋은 생각입니다. 계약 조건을 먼저 확인하세요.']},
 bank:{visitor:'직장인 지호',role:'고객',small:'이번 달부터 적금을 시작하려고요.',favor:'새 계좌 상담 절차를 직원에게 확인해 주실래요?',staff:'어서 오세요. 금융 상담을 도와드리겠습니다.',question:'자금을 어떤 목적으로 관리하시나요?',answer:['비상금을 모으고 싶어요.','주거 자금을 준비하고 있어요.','투자 상품이 궁금해요.'],response:['예금 상품부터 보실까요?','목표에 맞는 상품을 살펴보죠.','게임 속 투자 상품을 확인해 보세요.']},
 park:{visitor:'러닝 크루 지민',role:'시민',small:'오늘 한강 바람이 좋네요.',favor:'코치에게 러닝 모임 위치를 물어봐 주실래요?',staff:'반가워요! 오늘은 어떤 활동을 할까요?',question:'오늘 공원에서 하고 싶은 일은?',answer:['가볍게 산책하고 싶어요.','러닝 크루에 관심 있어요.','커피 마시면서 쉬고 싶어요.'],response:['천천히 몸을 풀어 보세요.','러닝 활동을 살펴보죠.','피크닉과 카페도 있어요.']},
 home:{visitor:'이웃 은지',role:'이웃',small:'안녕하세요, 이웃이에요.',favor:'안부를 나누고 싶었어요.',staff:'집에서 잠깐 쉬어 가세요.',question:'집에서 무엇을 할까요?',answer:['휴식하기','집과 가구 확인하기','다음 일정 생각하기'],response:['편히 쉬세요.','내 집 정보를 확인해 보세요.','좋은 하루 보내세요.']}
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function socialState(s){if(!s.social||typeof s.social!=='object')s.social={rep:50,relations:{},done:{},task:null,incidents:0};const r=s.social;r.rep=clamp(Number(r.rep??50)||0,0,100);r.relations??={};r.done??={};r.incidents??=0;return r;}
export function relation(s,id){return socialState(s).relations[id]??0;}
export function applySocial(s,id,action,place){
 const r=socialState(s),week=s.week||1,tag=week+':'+id+':'+action;let delta=0,rep=0,stress=0,result='';
 if(s.ended)return {ok:false,result:'게임이 종료되었습니다.'};
 if(action==='hit'){delta=-25;rep=-12;stress=10;r.incidents++;if(r.task?.place===place)r.task=null;result='상대가 물러났습니다. 평판 -12 · 관계 -25 · 스트레스 +10';}
 else if(action==='apology'){if(r.done[tag])return {ok:false,result:'이미 이번 주에 사과했습니다.'};delta=8;rep=3;stress=-2;result='사과를 받아들였습니다. 관계 +8 · 평판 +3';}
 else if(action==='greet'||action==='good'||action==='rude'){if(r.done[tag])return {ok:false,result:'이번 주에 이미 반영한 대화입니다.'};delta=action==='rude'?-5:action==='good'?5:3;rep=action==='rude'?-2:1;stress=action==='rude'?2:-1;result='관계 '+(delta>=0?'+':'')+delta+' · 평판 '+(rep>=0?'+':'')+rep;}
 else if(action==='accept'){if(r.task)return {ok:false,result:'먼저 진행 중인 부탁을 완료하세요.'};if(r.done[week+':task:'+place])return {ok:false,result:'이번 주에는 이미 이 장소의 부탁을 완료했어요.'};r.task={id,place,week};return {ok:true,result:'부탁 수락 · 직원이 있는 상담 창구로 이동하세요.'};}
 else if(action==='complete'){if(!r.task||r.task.place!==place)return {ok:false,result:'진행 중인 부탁이 없어요.'};const task=r.task;r.task=null;r.done[week+':task:'+place]=true;r.relations[task.id]=clamp((r.relations[task.id]||0)+10,-100,100);delta=4;rep=5;stress=-5;s.relax=clamp((s.relax||0)+3,0,100);result='부탁 완료! 관계 +10 · 평판 +5 · 스트레스 -5';}
 else return {ok:false,result:''};
 r.done[tag]=true;r.relations[id]=clamp((r.relations[id]||0)+delta,-100,100);r.rep=clamp(r.rep+rep,0,100);s.stress=clamp((s.stress||0)+stress,0,100);return {ok:true,result};
}
