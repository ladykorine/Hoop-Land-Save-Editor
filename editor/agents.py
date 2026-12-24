"""Create unsigned pro players in Hoop Land's 1.20.3 season format."""

# Never clone a roster entry or the slot's career player. Both can contain
# player-specific history, injuries, contracts, awards and team references.
def empty_stats(number=-1):
    return dict(tid=0,num=number,GP=0,GS=0,DNP=0,INJ=0,W=0,L=0,MIN=[0]*6,
                PM=0,POS=0,PTS=0,FGM=0,FGA=0,TPM=0,TPA=0,FTM=0,FTA=0,
                REB=0,ORB=0,AST=0,STL=0,BLK=0,TO=0,PF=0,GW=0,DD=0,TD=0,POTG=0)

def empty_career():
    return {key:empty_stats() for key in
            ('season','seasonHighs','playoffs','playoffHighs','finals','finalsHighs')}

def uniform(skin):
    return dict(headAcc='none',headAccC='FFFFFF',headAcc2='0000',headAcc2C='',
                L_Shoulder=skin,R_Shoulder=skin,L_Elbow=skin,R_Elbow=skin,
                L_Wrist=skin,R_Wrist=skin,L_Knee=skin,R_Knee=skin,
                L_Shin=skin,R_Shin=skin,sockC='FFFFFF',shoeC='FFFFFF',
                laceC='FFFFFF',soleC='141020')

def free_agent(year,player_id,attrs):
    skin='C58761'
    return dict(
        id=player_id,tid=0,league=0,fn='',ln='',tag='',home='',ctry='US',loc=dict(x=0,y=0),
        age=22,ht=78,wt=220,yrs=0,num=0,gender=0,pos=4,teamPos=0,posRnk=0,linePos=0,
        rating=0.0,minutes=[0]*6,usage=0,pri=1,sec=0,arc='',pot=8,regressionAge=32,
        appearance=dict(skinC=skin,eyeC='26243A',unibrow=False,browC='382829',
                        hair='0011',hairC='382829',fHair='0000',fHairC='382829'),
        accessories=[uniform(skin) for _ in range(4)],
        suits=[dict(headAcc='none',headAccC='000000',jacketC='202020',shirtC='FFFFFF',
                    tieC='PRI',pantC='202020',shoeC='141020',laceC='',soleC='141020')],
        attributes={k:[10,15] for k in attrs},skills=[],
        tendencies=dict.fromkeys(('dunk floater hook post twoPoint threePoint pumpFake fades '
                                  'pass lob cross spin step offReb runPlay defReb takeCharge '
                                  'stealOnBall stealOffBall block').split(),0),
        tendencyTrend=[],
        gameStatus=dict(startPos=0,stamina=0,gradePoints=-1,grade=5,streak=0,matchup=0,
                        pressure=0,doubleTeam=0,xpEarned=0,relationship=0,onBench=False,
                        injured=False,isPlayer=False),
        gameStats=empty_stats(),
        season=dict(xp=[0]*5,ap=[0]*5,condition=100,morale=100,restDay=False,
                    injury=dict(yr=0,core=0,upperBody=0,lowerBody=0,minorSeverity=0,
                                majorSeverity=0,gamesOut=0,ageRegression=0,age=0),
                    onTradeBlock=0,regimen=0,focus=0,watch=False,scout=False,progress=0,
                    protect=False,retiring=False,gpa=0,relationship=0,legacyPoints=0,
                    following=False,legacy=0,gameHistory=dict(GP=0,W=0,L=0)),
        stats=[dict(league=0,yr=year,sal=0,season=[empty_stats(0)],playoffs=[],finals=[])],
        careerStats=empty_career(),awards=[],
        history=dict(coll=0,yrs=0,collegeStats=empty_career(),id=0,tid=0,
                     draft=dict(pk=0,rd=0,tid=0,otid=0,yr=0),fantasyDrafts=[],
                     expansionDrafts=[],injuries=[],yearDeclared=0,yearRetired=0,
                     yearInducted=0,causeOfDeath=0),
        careerGoals={k:dict(PTS=0,TPM=0,REB=0,AST=0,STL=0,BLK=0,TD=0)
                     for k in ('game','season','career')},
        contract=dict(tid=0,pid=0,type=0,yrs=0,sal=0,nil=0,opt=0,noTrd=0,
                      canExt=False,ext=dict(yrs=0,sal=0,opt=0,noTrd=0)),
        status=5,records=0)

def next_player_id(d):
    # uPID is the last ID allocated. Some imported leagues also have people
    # above that counter. Include staff, historical records and other pools.
    def ids(obj):
        if isinstance(obj,dict):
            for key,v in obj.items():
                if key in ('id','pid','playerId') and type(v) is int:
                    yield v
                elif isinstance(v,(list,dict)):
                    yield from ids(v)
        elif isinstance(obj,list):
            for v in obj:
                if isinstance(v,(list,dict)):
                    yield from ids(v)
    return max(d['meta']['uPID'],max(ids(d),default=0))+1
