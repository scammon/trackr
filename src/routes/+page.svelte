<script lang="ts">
	import { page } from '$app/stores';
	import Calendar from '$lib/components/Calendar.svelte';
	import DayModal from '$lib/components/DayModal.svelte';
	
	let { data } = $props();
	
	const session = $derived($page.data.session);
	
	let selectedDate = $state<string | null>(null);
	let showDayModal = $state(false);
	
	function handleDayClick(date: string) {
		selectedDate = date;
		showDayModal = true;
	}
	
	function closeDayModal() {
		showDayModal = false;
		selectedDate = null;
	}
</script>

<svelte:head>
	<title>Trackr - Activity Tracker</title>
</svelte:head>

{#if session?.user}
	<div class="dashboard animate-fade-in">
		<div class="dashboard-header">
			<div class="greeting">
				<h1>Your Journey</h1>
				<p class="subtitle">Track your daily progress and build lasting habits</p>
			</div>
			<div class="stats">
				<div class="stat-card">
					<span class="stat-value">{data.activities?.length || 0}</span>
					<span class="stat-label">Activities</span>
				</div>
				<div class="stat-card streak">
					<span class="stat-value">🔥 {data.streak || 0}</span>
					<span class="stat-label">Day Streak</span>
				</div>
			</div>
		</div>
		
		{#if data.achievements && data.achievements.length > 0}
			<div class="achievements-section">
				<h3 class="section-title">Achievements</h3>
				<div class="achievements-grid">
					{#each data.achievements as achievement}
						<div 
							class="achievement-card" 
							class:earned={achievement.earned}
							class:in-progress={!achievement.earned && achievement.progress > 0}
						>
							<div class="achievement-icon-wrapper">
								<span class="achievement-icon">{achievement.icon}</span>
							</div>
							<div class="achievement-info">
								<span class="achievement-name">{achievement.name}</span>
								<span class="achievement-desc">{achievement.description}</span>
							</div>
							<div class="achievement-status-group">
								{#if achievement.earned}
									<div class="achievement-count" title="Earned {achievement.timesEarned} time{achievement.timesEarned !== 1 ? 's' : ''}">
										<span class="count-number">×{achievement.timesEarned}</span>
									</div>
								{/if}
								{#if achievement.progressToNext > 0 || !achievement.earned}
									<div class="achievement-progress" class:compact={achievement.earned}>
										<div class="progress-bar">
											<div 
												class="progress-fill" 
												style="width: {((achievement.earned ? achievement.progressToNext : achievement.progress) / achievement.requirement) * 100}%"
											></div>
										</div>
										<span class="progress-text">
											{achievement.earned ? achievement.progressToNext : achievement.progress}/{achievement.requirement}
										</span>
									</div>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
		
		<Calendar 
			activities={data.activities || []} 
			entries={data.entries || []}
			achievementDates={data.achievementDates || {}}
			onDayClick={handleDayClick}
		/>
		
		{#if showDayModal && selectedDate}
			<DayModal
				date={selectedDate}
				activities={data.activities || []}
				entry={data.entries?.find(e => e.date === selectedDate)}
				userSettings={data.settings}
				onClose={closeDayModal}
			/>
		{/if}
	</div>
{:else}
	<div class="landing animate-fade-in">
		<div class="hero">
			<div class="hero-badge">Build Better Habits</div>
			<h1>Track Your <em>Progress</em>,<br/>Celebrate Your <em>Wins</em></h1>
			<p class="hero-description">
				A beautiful, minimal activity tracker that helps you stay consistent
				with your daily habits and share your journey with others.
			</p>
			
			<div class="hero-features">
				<div class="feature">
					<span class="feature-icon">📅</span>
					<span>Visual Calendar</span>
				</div>
				<div class="feature">
					<span class="feature-icon">✓</span>
					<span>Daily Check-ins</span>
				</div>
				<div class="feature">
					<span class="feature-icon">📝</span>
					<span>Journal Notes</span>
				</div>
				<div class="feature">
					<span class="feature-icon">👥</span>
					<span>Community Sharing</span>
				</div>
			</div>
			
			<div class="new-features">
				<h3 class="features-title">✨ What's New</h3>
				<div class="feature-cards">
					<div class="feature-card">
						<span class="feature-card-icon">🏆</span>
						<div class="feature-card-content">
							<strong>Achievements</strong>
							<span>Earn badges for 7-day, monthly, and yearly streaks. Unlock the Overachiever award!</span>
						</div>
					</div>
					<div class="feature-card">
						<span class="feature-card-icon">🎯</span>
						<div class="feature-card-content">
							<strong>Flexible Scheduling</strong>
							<span>Set "days off" per activity — maintain your streak even when life gets busy.</span>
						</div>
					</div>
					<div class="feature-card">
						<span class="feature-card-icon">🔗</span>
						<div class="feature-card-content">
							<strong>Invite Friends</strong>
							<span>Get your unique invite code and build habits together. Earn Recruiter status!</span>
						</div>
					</div>
					<div class="feature-card">
						<span class="feature-card-icon">📊</span>
						<div class="feature-card-content">
							<strong>Streak Leaderboard</strong>
							<span>See who's crushing it in the community with 100% completion streaks.</span>
						</div>
					</div>
				</div>
			</div>
			
			<div class="cta-section">
				<a href="/signup" class="btn btn-primary btn-lg">
					Get Started
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M5 12h14M12 5l7 7-7 7"/>
					</svg>
				</a>
				<span class="cta-note">Free with an invite code</span>
			</div>
		</div>
		
		<div class="demo-calendar">
			<div class="demo-header">
				<span class="demo-month">December 2025</span>
				<div class="demo-streak">🔥 12 day streak</div>
			</div>
			<div class="demo-grid">
				{#each ['S', 'M', 'T', 'W', 'T', 'F', 'S'] as day}
					<div class="demo-day-header">{day}</div>
				{/each}
				{#each Array(35) as _, i}
					{@const hasAchievement = i === 18}
					<div 
						class="demo-day" 
						class:demo-completed={[3, 4, 5, 10, 11, 12, 17, 18, 19, 24, 25, 26].includes(i)}
						class:demo-achievement={hasAchievement}
					>
						{#if hasAchievement}
							<span class="demo-achievement-icon">🔥</span>
						{/if}
						{i < 31 ? i + 1 : ''}
					</div>
				{/each}
			</div>
			<div class="demo-achievements">
				<span class="demo-badge earned">🔥 Week Warrior</span>
				<span class="demo-badge">🏆 Monthly Master</span>
			</div>
		</div>
	</div>
{/if}

<style>
	.dashboard {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
	}
	
	.dashboard-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: var(--space-xl);
		flex-wrap: wrap;
	}
	
	.greeting h1 {
		color: var(--color-text);
		margin-bottom: var(--space-sm);
	}
	
	.subtitle {
		color: var(--color-text-muted);
		font-size: 1.1rem;
	}
	
	.stats {
		display: flex;
		gap: var(--space-md);
	}
	
	.stat-card {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border-subtle);
		border-radius: var(--radius-lg);
		padding: var(--space-lg) var(--space-xl);
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 120px;
	}
	
	.stat-value {
		font-family: var(--font-display);
		font-size: 2.5rem;
		color: var(--color-primary);
	}
	
	.stat-label {
		color: var(--color-text-muted);
		font-size: 0.85rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	
	.stat-card.streak {
		background: linear-gradient(135deg, var(--color-bg-elevated) 0%, rgba(224, 120, 80, 0.1) 100%);
		border-color: var(--color-primary);
	}
	
	/* Achievements Section */
	.achievements-section {
		margin-bottom: var(--space-md);
	}
	
	.section-title {
		font-family: var(--font-display);
		font-size: 1.3rem;
		margin-bottom: var(--space-md);
		color: var(--color-text);
	}
	
	.achievements-grid {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		gap: var(--space-md);
	}
	
	.achievement-card {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-md) var(--space-lg);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border-subtle);
		border-radius: var(--radius-lg);
		transition: all 0.2s ease;
	}
	
	.achievement-card:hover {
		border-color: var(--color-border);
	}
	
	.achievement-card.earned {
		background: linear-gradient(135deg, var(--color-bg-elevated) 0%, rgba(122, 184, 147, 0.15) 100%);
		border-color: var(--color-accent);
	}
	
	.achievement-card.in-progress {
		background: linear-gradient(135deg, var(--color-bg-elevated) 0%, rgba(224, 168, 80, 0.1) 100%);
	}
	
	.achievement-icon-wrapper {
		position: relative;
		flex-shrink: 0;
	}
	
	.achievement-icon {
		font-size: 2rem;
	}
	
	
	.achievement-info {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	
	.achievement-name {
		font-weight: 600;
		color: var(--color-text);
	}
	
	.achievement-desc {
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}
	
	.achievement-status-group {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		margin-left: auto;
	}
	
	.achievement-count {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-accent);
		color: var(--color-bg);
		padding: var(--space-xs) var(--space-sm);
		border-radius: var(--radius-md);
		font-weight: 700;
		min-width: 40px;
	}
	
	.count-number {
		font-family: var(--font-mono);
		font-size: 1rem;
	}
	
	.achievement-progress.compact {
		min-width: 60px;
	}
	
	.achievement-progress.compact .progress-bar {
		height: 4px;
	}
	
	.achievement-progress.compact .progress-text {
		font-size: 0.7rem;
	}
	
	.achievement-progress {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 4px;
		min-width: 80px;
	}
	
	.progress-bar {
		width: 100%;
		height: 6px;
		background: var(--color-surface);
		border-radius: 3px;
		overflow: hidden;
	}
	
	.progress-fill {
		height: 100%;
		background: var(--color-warning);
		border-radius: 3px;
		transition: width 0.3s ease;
	}
	
	.progress-text {
		font-size: 0.75rem;
		color: var(--color-text-subtle);
		font-family: var(--font-mono);
	}
	
	/* Landing Page */
	.landing {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-3xl);
		align-items: center;
		min-height: 70vh;
	}
	
	.hero-badge {
		display: inline-block;
		background: var(--color-primary-subtle);
		color: var(--color-primary);
		padding: var(--space-xs) var(--space-md);
		border-radius: var(--radius-xl);
		font-size: 0.85rem;
		font-weight: 500;
		margin-bottom: var(--space-lg);
	}
	
	.hero h1 {
		font-size: clamp(2.5rem, 4vw, 3.5rem);
		line-height: 1.1;
		margin-bottom: var(--space-lg);
	}
	
	.hero h1 em {
		font-style: italic;
		color: var(--color-primary);
	}
	
	.hero-description {
		color: var(--color-text-muted);
		font-size: 1.15rem;
		line-height: 1.7;
		margin-bottom: var(--space-xl);
		max-width: 500px;
	}
	
	.hero-features {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-md);
	}
	
	.feature {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		background: var(--color-bg-elevated);
		padding: var(--space-sm) var(--space-md);
		border-radius: var(--radius-md);
		border: 1px solid var(--color-border-subtle);
		font-size: 0.9rem;
		color: var(--color-text-muted);
	}
	
	.feature-icon {
		font-size: 1.1rem;
	}
	
	/* Demo Calendar */
	.demo-calendar {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border-subtle);
		border-radius: var(--radius-xl);
		padding: var(--space-xl);
		box-shadow: var(--shadow-lg);
	}
	
	.demo-header {
		text-align: center;
		margin-bottom: var(--space-lg);
	}
	
	.demo-month {
		font-family: var(--font-display);
		font-size: 1.5rem;
		color: var(--color-text);
	}
	
	.demo-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: var(--space-xs);
	}
	
	.demo-day-header {
		text-align: center;
		font-size: 0.75rem;
		color: var(--color-text-subtle);
		padding: var(--space-sm);
		font-weight: 600;
	}
	
	.demo-day {
		aspect-ratio: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-sm);
		font-size: 0.85rem;
		color: var(--color-text-muted);
		background: var(--color-surface);
	}
	
	.demo-day.demo-completed {
		background: var(--color-accent-subtle);
		color: var(--color-accent);
		font-weight: 600;
	}
	
	.demo-day.demo-achievement {
		box-shadow: 0 0 0 2px var(--color-warning), 0 0 8px var(--color-warning);
		position: relative;
	}
	
	.demo-achievement-icon {
		position: absolute;
		top: -4px;
		right: -4px;
		font-size: 0.65rem;
	}
	
	.demo-streak {
		font-size: 0.85rem;
		color: var(--color-primary);
		margin-top: var(--space-sm);
	}
	
	.demo-achievements {
		display: flex;
		justify-content: center;
		gap: var(--space-sm);
		margin-top: var(--space-lg);
		flex-wrap: wrap;
	}
	
	.demo-badge {
		font-size: 0.75rem;
		padding: var(--space-xs) var(--space-sm);
		background: var(--color-surface);
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		opacity: 0.6;
	}
	
	.demo-badge.earned {
		background: var(--color-accent-subtle);
		color: var(--color-accent);
		opacity: 1;
	}
	
	/* New Features Section */
	.new-features {
		margin-top: var(--space-2xl);
		padding-top: var(--space-xl);
		border-top: 1px solid var(--color-border-subtle);
	}
	
	.features-title {
		font-family: var(--font-display);
		font-size: 1.2rem;
		color: var(--color-text);
		margin-bottom: var(--space-lg);
	}
	
	.feature-cards {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-md);
	}
	
	.feature-card {
		display: flex;
		gap: var(--space-md);
		padding: var(--space-md);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border-subtle);
		border-radius: var(--radius-md);
		transition: all 0.2s ease;
	}
	
	.feature-card:hover {
		border-color: var(--color-border);
		transform: translateY(-2px);
	}
	
	.feature-card-icon {
		font-size: 1.5rem;
		flex-shrink: 0;
	}
	
	.feature-card-content {
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	
	.feature-card-content strong {
		color: var(--color-text);
		font-size: 0.95rem;
	}
	
	.feature-card-content span {
		color: var(--color-text-muted);
		font-size: 0.8rem;
		line-height: 1.4;
	}
	
	/* CTA Section */
	.cta-section {
		margin-top: var(--space-2xl);
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: var(--space-sm);
	}
	
	.btn-lg {
		padding: var(--space-md) var(--space-xl);
		font-size: 1.1rem;
		display: flex;
		align-items: center;
		gap: var(--space-sm);
	}
	
	.cta-note {
		font-size: 0.85rem;
		color: var(--color-text-subtle);
	}
	
	@media (max-width: 900px) {
		.landing {
			grid-template-columns: 1fr;
			text-align: center;
		}
		
		.hero-description {
			margin-left: auto;
			margin-right: auto;
		}
		
		.hero-features {
			justify-content: center;
		}
		
		.demo-calendar {
			max-width: 400px;
			margin: 0 auto;
		}
		
		.feature-cards {
			grid-template-columns: 1fr;
		}
		
		.cta-section {
			align-items: center;
		}
	}
</style>

