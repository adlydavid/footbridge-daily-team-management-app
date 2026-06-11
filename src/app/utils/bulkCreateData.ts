export const createInitialNotesAndGoals = async (API_URL: string, headers: any) => {
  const hasCreatedData = localStorage.getItem('notes_goals_created');
  if (hasCreatedData === 'true') return;

  try {
    console.log('🔄 Creating 1-on-1 notes and goals...');

    // Fetch current employees
    const empRes = await fetch(`${API_URL}/employees`, { headers });
    if (!empRes.ok) return;
    const emps = await empRes.json();

    // Helper to find employee by name
    const findEmp = (name: string) => emps.find((e: any) => e.name === name);

    // Create 1-on-1 notes for May 17-23, 2026
    const week1Notes = [
      { emp: 'Justin Kyhos', wins: '302 dials, 33 MOATs, hit dial and MOAT goals', issues: 'Only 2 subs, missed 3-sub minimum. Low LinkedIn InMail acceptance rate', coaching: 'Improve MOAT-to-sub conversion and tighten targeting', actionItems: 'Convert more MOATs into submissions' },
      { emp: 'Reed Szemplinski', wins: '379 dials, 20 MOATs, hit dial goal', issues: 'Missed submittal goal with only 2 subs', coaching: 'Push MOATs above minimum and get to 3+ subs', actionItems: 'Increase submission rate' },
      { emp: 'Davis Cote', wins: '396 dials, 30 MOATs, strong call activity', issues: 'Only 1 sub from 30 MOATs - conversion too low', coaching: 'Convert qualified conversations into submittals', actionItems: 'Improve MOAT-to-submission conversion' },
      { emp: 'Alli Eames', wins: '552 dials, 33 MOATs, 4 subs - hit all KPI goals', issues: 'Call conversion rate was low', coaching: 'Maintain submittals while improving connect and conversation rate', actionItems: 'Focus on call quality' },
      { emp: 'Aaron Garrison', wins: '9 subs - best on team, 26 MOATs', issues: 'Only 155 dials, missed dial goal', coaching: 'Keep production high and increase call/LinkedIn activity', actionItems: 'Increase outbound volume' },
      { emp: 'Joe Calabro', wins: '25 MOATs, hit MOAT goal', issues: '60 dials, very light LinkedIn usage, only 1 sub', coaching: 'Increase outbound volume and convert MOATs into 3+ subs', actionItems: 'Boost dial activity and submissions' },
      { emp: 'Mary Halvorsen', wins: '267 dials, 50 connects, 26 MOATs', issues: 'Missed dials slightly, only 2 subs', coaching: 'Get over 300 dials and convert activity into 3+ subs', actionItems: 'Increase dials and submissions' },
      { emp: 'Camryn Campbell', wins: '293 dials, 25 MOATs, hit MOAT goal', issues: 'Only 1 sub, missed submittal goal', coaching: 'Push above 300 dials and improve MOAT-to-sub conversion', actionItems: 'Focus on submissions' },
      { emp: 'Ian Daly', wins: '298 dials, close to goal', issues: 'Only 17 MOATs and 2 subs - missed both goals', coaching: 'Increase candidate activity, get to 20+ MOATs, and reach 3+ subs', actionItems: 'Increase MOATs and submissions' },
      { emp: 'Jason Endres', wins: '637 dials, 10 meetings, 4 BCs - hit both KPI goals', issues: 'None - clean week', coaching: 'Maintain 500+ dials and 10+ meetings while increasing BCs', actionItems: 'Keep up strong performance' },
      { emp: 'Eli LeRoy', wins: '20 meetings - doubled the 10-meeting goal', issues: 'Only 371 dials, missed dial goal', coaching: 'Keep meetings high while bringing dials back over 500', actionItems: 'Increase dial volume' },
      { emp: 'Charlotte McCabe', wins: '672 dials - highest on sales team, 18 BCs', issues: 'Only 7 meetings, missed meeting goal', coaching: 'Convert activity into 10+ meetings', actionItems: 'Turn conversations into meetings' },
      { emp: 'Paige Madden', wins: '453 dials, 35 connects, 15 BCs', issues: 'Only 3 meetings, missed both KPI goals', coaching: 'Increase dials over 500 and turn conversations into meetings', actionItems: 'Schedule more meetings' },
      { emp: 'Bryn Vaydik', wins: '34 connects, 14 BCs', issues: '281 dials, only 1 meeting - missed both goals', coaching: 'Increase call volume and convert conversations into scheduled meetings', actionItems: 'Boost dials and meetings' },
      { emp: 'Hannah Wilkinson', wins: 'Some activity logged', issues: '178 dials, 0 meetings, 0 BCs - below standards', coaching: 'Increase activity volume and get meetings on the board', actionItems: 'Complete sales activity review' },
    ];

    // Create 1-on-1 notes for June 7, 2026
    const week2Notes = [
      { emp: 'Justin Kyhos', wins: '354 calls - strongest volume on team', issues: 'Only 16 MOATs and 2 subs, below targets', coaching: 'Turn call volume into more MOATs and hit 3+ subs', actionItems: 'Improve call-to-MOAT conversion' },
      { emp: 'Mary Halvorsen', wins: '3 subs - hit target, solid output', issues: '240 calls, 18 MOATs - below targets', coaching: 'Increase calls to 300 and MOATs to 25 while maintaining subs', actionItems: 'Increase activity volume' },
      { emp: 'Aaron Garrison', wins: '3 subs - good output', issues: '224 calls, 18 MOATs - below targets', coaching: 'Push calls and MOATs higher to create more pipeline', actionItems: 'Increase front-end activity' },
      { emp: 'Camryn Campbell', wins: '21 MOATs - good activity', issues: '0 submissions', coaching: 'Review candidate quality, job matching, and submission blockers', actionItems: 'Convert MOATs to submissions' },
      { emp: 'Alli Eames', wins: '3 subs, 24 MOATs - efficient week despite low calls', issues: 'Only 106 calls', coaching: 'Keep conversion high and bring calls closer to 300', actionItems: 'Increase call volume' },
      { emp: 'Joe Calabro', wins: 'Moderate activity', issues: '163 calls, 18 MOATs, 1 sub - below all targets', coaching: 'Increase calls, get to 25 MOATs, and drive 3+ subs', actionItems: 'Boost all activity metrics' },
      { emp: 'Ian Daly', wins: '3 subs from limited activity', issues: '86 calls, 16 MOATs - low volume', coaching: 'Increase activity volume while keeping submission quality', actionItems: 'Scale up activity' },
      { emp: 'Reed Szemplinski', wins: '4 subs - strong delivery output', issues: '0 calls logged', coaching: 'Confirm call tracking/expectations and maintain 3+ subs', actionItems: 'Review call data tracking' },
      { emp: 'Davis Cote', wins: 'Some activity', issues: '83 calls, 16 MOATs, 1 sub - below all targets', coaching: 'Build daily call plan, reach 25 MOATs, and improve conversion', actionItems: 'Create structured activity plan' },
      { emp: 'James Nash', wins: '12 meetings - best sales output', issues: '32 calls, 15 BCs - below targets', coaching: 'Keep meeting quality high, increase calls, push BCs toward 25+', actionItems: 'Increase top-of-funnel activity' },
      { emp: 'Jason Endres', wins: '8 meetings, solid activity', issues: '36 calls, only 6 BCs', coaching: 'Convert call activity into more BCs and finish closer to 10+ meetings', actionItems: 'Strengthen BC creation' },
      { emp: 'Charlotte McCabe', wins: '28 BCs - hit target', issues: '0 calls logged, only 5 meetings', coaching: 'Confirm call tracking, increase meetings, maintain BC output', actionItems: 'Review call data and meeting pipeline' },
      { emp: 'Eli LeRoy', wins: '7 meetings - decent activity', issues: '0 calls logged, 8 BCs below target', coaching: 'Confirm call tracking, build more BCs, push toward 10 meetings', actionItems: 'Increase top-of-funnel metrics' },
      { emp: 'Bryn Vaydik', wins: '9 BCs, some activity', issues: '0 calls logged, only 3 meetings', coaching: 'Clarify sales role expectations, increase meetings and pipeline activity', actionItems: 'Reset weekly activity targets' },
      { emp: 'Paige Madden', wins: 'Light activity', issues: '5 calls, 3 BCs, 1 meeting - very light week', coaching: 'Understand blockers, reset weekly activity plan, identify top accounts', actionItems: 'Create focused account plan' },
      { emp: 'Hannah Wilkinson', wins: '5 subs - best on recruiting team', issues: '52 calls, 10 MOATs - low volume', coaching: 'Understand if role differs from RM target, maintain delivery output', actionItems: 'Confirm role expectations and targets' },
    ];

    // Create notes for Week 1 (May 17-23)
    for (const note of week1Notes) {
      const employee = findEmp(note.emp);
      if (employee) {
        await fetch(`${API_URL}/notes`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            employeeId: employee.id,
            date: '2026-05-23',
            wins: note.wins,
            issues: note.issues,
            coaching: note.coaching,
            actionItems: note.actionItems,
          }),
        });
        console.log(`✅ Created Week 1 note for ${note.emp}`);
      }
    }

    // Create notes for Week 2 (June 7)
    for (const note of week2Notes) {
      const employee = findEmp(note.emp);
      if (employee) {
        await fetch(`${API_URL}/notes`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            employeeId: employee.id,
            date: '2026-06-07',
            wins: note.wins,
            issues: note.issues,
            coaching: note.coaching,
            actionItems: note.actionItems,
          }),
        });
        console.log(`✅ Created Week 2 note for ${note.emp}`);
      }
    }

    // Create 2 goals for each employee based on their performance patterns
    const goalsData = [
      { emp: 'Justin Kyhos', goals: [
        { title: 'Improve MOAT-to-Submission Conversion', description: 'Convert 25+ MOATs into 3+ submissions weekly', progress: 40 },
        { title: 'Optimize LinkedIn InMail Strategy', description: 'Increase InMail acceptance rate through better targeting', progress: 20 }
      ]},
      { emp: 'Reed Szemplinski', goals: [
        { title: 'Achieve 3+ Weekly Submissions', description: 'Consistently hit the 3-submission minimum each week', progress: 50 },
        { title: 'Maintain Strong Dial Volume', description: 'Keep 350+ dials per week while improving conversion', progress: 70 }
      ]},
      { emp: 'Davis Cote', goals: [
        { title: 'Double Submission Rate', description: 'Convert strong MOAT volume into 3+ weekly submissions', progress: 30 },
        { title: 'Build Structured Daily Call Plan', description: 'Create consistent daily routine for 300+ weekly dials', progress: 40 }
      ]},
      { emp: 'Alli Eames', goals: [
        { title: 'Maintain Submission Excellence', description: 'Continue hitting 3+ submissions while scaling activity', progress: 80 },
        { title: 'Increase Call Volume to 300+', description: 'Scale from 100-200 to 300+ dials per week', progress: 50 }
      ]},
      { emp: 'Aaron Garrison', goals: [
        { title: 'Sustain Top Submission Performance', description: 'Maintain 6+ submissions per week as team leader', progress: 90 },
        { title: 'Scale Outbound Activity Volume', description: 'Increase dials from 150-200 to 300+ per week', progress: 40 }
      ]},
      { emp: 'Joe Calabro', goals: [
        { title: 'Hit All Three Core KPIs', description: 'Achieve 300 calls, 25 MOATs, 3 subs in same week', progress: 35 },
        { title: 'Increase LinkedIn Recruiter Usage', description: 'Build consistent daily LinkedIn outreach routine', progress: 25 }
      ]},
      { emp: 'Mary Halvorsen', goals: [
        { title: 'Reach 300+ Weekly Dials', description: 'Scale from 240-270 to 300+ consistent dial volume', progress: 70 },
        { title: 'Achieve 25+ MOATs Weekly', description: 'Push from 18-26 to 25+ MOATs consistently', progress: 65 }
      ]},
      { emp: 'Camryn Campbell', goals: [
        { title: 'Convert MOATs into Submissions', description: 'Turn 20+ MOATs into 3+ weekly submissions', progress: 30 },
        { title: 'Exceed 300 Dial Target', description: 'Consistently hit 300+ dials per week', progress: 60 }
      ]},
      { emp: 'Ian Daly', goals: [
        { title: 'Scale Activity to Hit All KPIs', description: 'Reach 300 calls, 25 MOATs, 3 subs in same week', progress: 45 },
        { title: 'Maintain High Submission Quality', description: 'Keep strong conversion rate while increasing volume', progress: 70 }
      ]},
      { emp: 'Jason Endres', goals: [
        { title: 'Maintain 10+ Weekly Meetings', description: 'Consistently hit or exceed 10 meetings per week', progress: 85 },
        { title: 'Increase BC Creation to 25+', description: 'Scale from 4-6 to 25+ business conversations weekly', progress: 30 }
      ]},
      { emp: 'Eli LeRoy', goals: [
        { title: 'Sustain High Meeting Output', description: 'Maintain 15-20 meetings per week', progress: 90 },
        { title: 'Scale Dial Volume to 500+', description: 'Increase from 300-400 to 500+ dials weekly', progress: 40 }
      ]},
      { emp: 'Charlotte McCabe', goals: [
        { title: 'Convert Activity into 10+ Meetings', description: 'Turn strong dial and BC volume into meetings', progress: 50 },
        { title: 'Maintain BC Excellence', description: 'Keep 25+ business conversations per week', progress: 85 }
      ]},
      { emp: 'Paige Madden', goals: [
        { title: 'Reach 500+ Weekly Dials', description: 'Scale from 400-450 to 500+ consistent dials', progress: 60 },
        { title: 'Schedule 10+ Weekly Meetings', description: 'Convert conversations into 10+ weekly meetings', progress: 25 }
      ]},
      { emp: 'Bryn Vaydik', goals: [
        { title: 'Increase to 10+ Weekly Meetings', description: 'Scale from 1-3 to 10+ meetings per week', progress: 20 },
        { title: 'Build 500+ Dial Routine', description: 'Establish consistent daily calling to hit 500+ weekly', progress: 30 }
      ]},
      { emp: 'Hannah Wilkinson', goals: [
        { title: 'Clarify Role and KPI Targets', description: 'Define whether recruiting or sales focused', progress: 50 },
        { title: 'Maintain Strong Submission Output', description: 'Continue 3-5 submissions per week', progress: 90 }
      ]},
      { emp: 'James Nash', goals: [
        { title: 'Increase Top-of-Funnel Activity', description: 'Push calls and BCs toward targets while maintaining meetings', progress: 55 },
        { title: 'Maintain Meeting Excellence', description: 'Continue producing 10+ meetings per week', progress: 95 }
      ]},
    ];

    // Create goals for all employees
    for (const item of goalsData) {
      const employee = findEmp(item.emp);
      if (employee) {
        for (const goal of item.goals) {
          await fetch(`${API_URL}/employee-goals`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
              employeeId: employee.id,
              title: goal.title,
              description: goal.description,
              status: goal.progress >= 70 ? 'In Progress' : 'Not Started',
              progress: goal.progress,
            }),
          });
        }
        console.log(`✅ Created 2 goals for ${item.emp}`);
      }
    }

    console.log('✅ All 1-on-1 notes and goals created!');
    localStorage.setItem('notes_goals_created', 'true');
  } catch (error) {
    console.error('❌ Error creating notes and goals:', error);
  }
};
