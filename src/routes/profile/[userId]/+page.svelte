<script lang="ts">
	import { page } from '$app/stores';
	
	let { data } = $props();
	
	const session = $derived($page.data.session);
	
	// Helper to parse avatar (handles emoji: prefix)
	function parseAvatar(image: string | null): { type: 'emoji' | 'image' | 'placeholder'; value: string | null } {
		if (!image) return { type: 'placeholder', value: null };
		if (image.startsWith('emoji:')) {
			return { type: 'emoji', value: image.replace('emoji:', '') };
		}
		return { type: 'image', value: image };
	}
	
	const profileAvatar = $derived(parseAvatar(data.profile?.image || null));
	
	let currentDate = $state(new Date());
	
	const year = $derived(currentDate.getFullYear());
	const month = $derived(currentDate.getMonth());
	
	const monthNames = [
		'January', 'February', 'March', 'April', 'May', 'June',
		'July', 'August', 'September', 'October', 'November', 'December'
	];
	
	const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
	
	const calendarDays = $derived.by(() => {
		const firstDay = new Date(year, month, 1);
		const lastDay = new Date(year, month + 1, 0);
		const startPadding = firstDay.getDay();
		const daysInMonth = lastDay.getDate();
		
		const days: { date: Date; isCurrentMonth: boolean; dateStr: string }[] = [];
		
		for (let i = startPadding - 1; i >= 0; i--) {
			const date = new Date(year, month, -i);
			days.push({ date, isCurrentMonth: false, dateStr: formatDate(date) });
		}
		
		for (let i = 1; i <= daysInMonth; i++) {
			const date = new Date(year, month, i);
			days.push({ date, isCurrentMonth: true, dateStr: formatDate(date) });
		}
		
		const remaining = 42 - days.length;
		for (let i = 1; i <= remaining; i++) {
			const date = new Date(year, month + 1, i);
			days.push({ date, isCurrentMonth: false, dateStr: formatDate(date) });
		}
		
		return days;
	});
	
	function formatDate(date: Date): string {
		return date.toISOString().split('T')[0];
	}
	
	function isToday(date: Date): boolean {
		const today = new Date();
		return date.toDateString() === today.toDateString();
	}
	
	function getEntryForDate(dateStr: string) {
		return data.profile?.entries?.find(e => e.date === dateStr);
	}
	
	function getCompletionPercentage(entry: any): number {
		return entry?.completionPercentage || 0;
	}
	
	interface ActivityRingSegment {
		color: string;
		completed: boolean;
		dasharray: string;
		dashoffset: number;
	}
	
	function getActivityRingSegments(entry: any): ActivityRingSegment[] {
		if (!entry || !data.profile?.publicActivities?.length) return [];
		
		const publicActivities = data.profile.publicActivities;
		if (publicActivities.length === 0) return [];
		
		const segmentSize = 100 / publicActivities.length;
		const completedSet = new Set(entry.completedActivities || []);
		
		return publicActivities.map((activity, index) => {
			const isCompleted = completedSet.has(activity._id);
			const dashoffset = 25 - (index * segmentSize);
			
			return {
				color: isCompleted ? activity.color : 'var(--color-border)',
				completed: isCompleted,
				dasharray: `${segmentSize - 1} ${100 - segmentSize + 1}`,
				dashoffset
			};
		});
	}
	
	function prevMonth() {
		currentDate = new Date(year, month - 1, 1);
	}
	
	function nextMonth() {
		currentDate = new Date(year, month + 1, 1);
	}
</script>

<svelte:head>
	<title>{data.profile?.name || 'Profile'} - Trackr</title>
</svelte:head>

{#if data.error}
	<div class="error-page animate-fade-in">
		<div class="error-icon">😕</div>
		<h2>{data.error}</h2>
		<a href="/community" class="btn btn-primary">Back to Community</a>
	</div>
{:else if data.profile}
	<div class="profile-page animate-fade-in">
		<div class="profile-header">
			<a href="/community" class="back-link">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M19 12H5M12 19l-7-7 7-7"/>
				</svg>
				Back to Community
			</a>
			
			<div class="profile-info">
				{#if profileAvatar.type === 'emoji'}
					<span class="profile-avatar profile-avatar-emoji">{profileAvatar.value}</span>
				{:else}
					<img 
						src={profileAvatar.value || 'https://via.placeholder.com/80'} 
						alt={data.profile.name}
						class="profile-avatar"
					/>
				{/if}
				<div class="profile-details">
					<h1>{data.profile.name}</h1>
					<div class="profile-stats">
						<div class="profile-stat">
							<span class="stat-value">🔥 {data.profile.streak}</span>
							<span class="stat-label">Day Streak</span>
						</div>
						<div class="profile-stat">
							<span class="stat-value">{data.profile.totalActivities}</span>
							<span class="stat-label">Activities</span>
						</div>
						<div class="profile-stat">
							<span class="stat-value">{data.profile.entries.length}</span>
							<span class="stat-label">Public Days</span>
						</div>
					</div>
				</div>
			</div>
		</div>
		
		{#if data.profile.achievements.some(a => a.earned)}
			<div class="profile-achievements">
				<h3>Achievements</h3>
				<div class="achievements-display">
					{#each data.profile.achievements.filter(a => a.earned) as achievement}
						<div class="achievement-badge">
							<span class="badge-icon">{achievement.icon}</span>
							<div class="badge-info">
								<span class="badge-name">{achievement.name}</span>
							</div>
							<span class="badge-count">×{achievement.timesEarned}</span>
						</div>
					{/each}
				</div>
			</div>
		{/if}
		
		{#if data.profile.publicActivities && data.profile.publicActivities.length > 0}
			<div class="profile-activities">
				<h3>Activities</h3>
				<div class="activities-display">
					{#each data.profile.publicActivities as activity}
						<div class="activity-card" style="border-color: {activity.color}">
							<span class="activity-icon" style="background: {activity.color}20">{activity.icon}</span>
							<div class="activity-details">
								<span class="activity-name">{activity.name}</span>
								<div class="activity-stats">
									<span class="days-completed">✅ {activity.daysCompleted} day{activity.daysCompleted !== 1 ? 's' : ''} completed</span>
									{#if activity.longestStreak > 0}
										<span class="longest-streak">🔥 {activity.longestStreak} day longest streak</span>
									{/if}
									{#if activity.startDate}
										<span class="start-date">Started {new Date(activity.startDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
									{/if}
								</div>
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
		
		<div class="public-calendar card">
			<div class="calendar-header">
				<button class="nav-btn" onclick={prevMonth} aria-label="Previous month">
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M15 18l-6-6 6-6"/>
					</svg>
				</button>
				
				<h2>{monthNames[month]} {year}</h2>
				
				<button class="nav-btn" onclick={nextMonth} aria-label="Next month">
					<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M9 18l6-6-6-6"/>
					</svg>
				</button>
			</div>
			
			<div class="calendar-grid">
				{#each dayNames as day}
					<div class="day-header">{day}</div>
				{/each}
				
				{#each calendarDays as { date, isCurrentMonth, dateStr }}
					{@const entry = getEntryForDate(dateStr)}
					{@const segments = getActivityRingSegments(entry)}
					<div 
						class="day-cell"
						class:other-month={!isCurrentMonth}
						class:today={isToday(date)}
						class:has-entry={entry}
					>
						<span class="day-number">{date.getDate()}</span>
						
						{#if entry && segments.length > 0}
							<div class="completion-ring">
								<svg viewBox="0 0 36 36">
									<circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--color-border)" stroke-width="3"/>
									{#each segments as segment}
										<circle 
											cx="18" cy="18" r="15.5" fill="none" 
											stroke={segment.color} 
											stroke-width="3"
											stroke-dasharray={segment.dasharray} 
											stroke-dashoffset={segment.dashoffset}
										/>
									{/each}
								</svg>
							</div>
							{#if entry.notes}
								<span class="note-indicator">📝</span>
							{/if}
						{/if}
					</div>
				{/each}
			</div>
			
			<div class="calendar-note">
				<span class="note-icon">📢</span>
				<span>Showing progress for {data.profile.name}'s public activities</span>
			</div>
		</div>
		
		{#if data.profile.entries.length > 0}
			<div class="recent-entries">
				<h3>Recent Activity</h3>
				<div class="entries-list">
					{#each data.profile.entries.slice(0, 10) as entry}
						<div class="entry-item card">
							<div class="entry-date-display">
								<span class="entry-day">{new Date(entry.date + 'T00:00:00').getDate()}</span>
								<span class="entry-month">{monthNames[new Date(entry.date + 'T00:00:00').getMonth()].slice(0, 3)}</span>
							</div>
							
							<div class="entry-content">
								{#if entry.showCompletionOnly}
									<div class="completion-only">
										<span class="completion-value">{entry.completionPercentage}%</span>
										<span class="completion-text">completed</span>
									</div>
								{:else if entry.displayActivities.length > 0}
									<div class="activities-pills">
										{#each entry.displayActivities as activity}
											<span class="activity-pill" style="background: {activity.color}20; border-color: {activity.color}">
												{activity.icon} {activity.name}
											</span>
										{/each}
									</div>
								{:else}
									<span class="completion-badge">{entry.completionPercentage}% complete</span>
								{/if}
								
								{#if entry.notes}
									<p class="entry-notes">{entry.notes}</p>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</div>
{/if}

<style>
	.error-page {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: var(--space-lg);
		min-height: 50vh;
		text-align: center;
	}
	
	.error-icon {
		font-size: 4rem;
	}
	
	.profile-page {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-width: 900px;
		margin: 0 auto;
	}
	
	.back-link {
		display: inline-flex;
		align-items: center;
		gap: var(--space-sm);
		color: var(--color-text-muted);
		font-size: 0.9rem;
		margin-bottom: var(--space-lg);
		transition: color 0.2s ease;
	}
	
	.back-link:hover {
		color: var(--color-primary);
	}
	
	.profile-info {
		display: flex;
		align-items: center;
		gap: var(--space-xl);
	}
	
	.profile-avatar {
		width: 100px;
		height: 100px;
		border-radius: 50%;
		border: 4px solid var(--color-border);
	}
	
	.profile-avatar-emoji {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-surface);
		font-size: 3.5rem;
	}
	
	.profile-details h1 {
		font-size: 2rem;
		margin-bottom: var(--space-md);
	}
	
	.profile-stats {
		display: flex;
		gap: var(--space-xl);
	}
	
	.profile-stat {
		display: flex;
		flex-direction: column;
		align-items: center;
	}
	
	.profile-stat .stat-value {
		font-family: var(--font-display);
		font-size: 1.5rem;
		color: var(--color-primary);
	}
	
	.profile-stat .stat-label {
		font-size: 0.8rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	
	.profile-achievements h3,
	.profile-activities h3,
	.recent-entries h3 {
		font-family: var(--font-display);
		font-size: 1.3rem;
		margin-bottom: var(--space-md);
	}
	
	/* Activities Display */
	.activities-display {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
		gap: var(--space-md);
	}
	
	.activity-card {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		background: var(--color-bg-elevated);
		border: 2px solid;
		padding: var(--space-md);
		border-radius: var(--radius-lg);
	}
	
	.activity-card .activity-icon {
		width: 48px;
		height: 48px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.5rem;
		border-radius: var(--radius-md);
		flex-shrink: 0;
	}
	
	.activity-details {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.activity-details .activity-name {
		font-weight: 600;
		font-size: 1rem;
	}
	
	.activity-stats {
		display: flex;
		gap: var(--space-sm);
		flex-wrap: wrap;
	}
	
	.days-completed {
		font-size: 0.85rem;
		color: var(--color-accent);
		font-weight: 500;
	}
	
	.longest-streak {
		font-size: 0.85rem;
		color: var(--color-warning);
		font-weight: 500;
	}
	
	.start-date {
		font-size: 0.8rem;
		color: var(--color-text-muted);
	}
	
	.achievements-display {
		display: flex;
		gap: var(--space-md);
		flex-wrap: wrap;
	}
	
	.achievement-badge {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-accent);
		padding: var(--space-sm) var(--space-md);
		border-radius: var(--radius-lg);
	}
	
	.badge-icon {
		font-size: 1.5rem;
	}
	
	.badge-info {
		display: flex;
		flex-direction: column;
	}
	
	.badge-name {
		font-weight: 600;
		font-size: 0.9rem;
	}
	
	.badge-count {
		font-family: var(--font-mono);
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-bg);
		background: var(--color-accent);
		padding: 2px 8px;
		border-radius: var(--radius-sm);
		margin-left: auto;
	}
	
	/* Calendar Styles */
	.public-calendar {
		padding: var(--space-xl);
	}
	
	.calendar-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: var(--space-lg);
	}
	
	.calendar-header h2 {
		font-size: 1.5rem;
	}
	
	.nav-btn {
		width: 40px;
		height: 40px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-md);
		color: var(--color-text-muted);
		transition: all 0.2s ease;
		background: none;
		border: none;
		cursor: pointer;
	}
	
	.nav-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text);
	}
	
	.calendar-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: 4px;
	}
	
	.day-header {
		text-align: center;
		padding: var(--space-sm);
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-text-subtle);
	}
	
	.day-cell {
		aspect-ratio: 1;
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		min-height: 50px;
	}
	
	.day-cell.other-month {
		opacity: 0.3;
	}
	
	.day-cell.today {
		border: 2px solid var(--color-primary);
	}
	
	.day-cell.has-entry {
		background: var(--color-accent-subtle);
	}
	
	.day-number {
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--color-text);
		z-index: 1;
	}
	
	.completion-ring {
		position: absolute;
		inset: 4px;
		pointer-events: none;
	}
	
	.completion-ring svg {
		width: 100%;
		height: 100%;
		transform: rotate(-90deg);
	}
	
	.note-indicator {
		position: absolute;
		bottom: 2px;
		right: 2px;
		font-size: 0.6rem;
	}
	
	.calendar-note {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
		margin-top: var(--space-lg);
		padding-top: var(--space-md);
		border-top: 1px solid var(--color-border-subtle);
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}
	
	/* Recent Entries */
	.entries-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}
	
	.entry-item {
		display: flex;
		gap: var(--space-lg);
		padding: var(--space-md) var(--space-lg);
	}
	
	.entry-date-display {
		display: flex;
		flex-direction: column;
		align-items: center;
		min-width: 50px;
	}
	
	.entry-day {
		font-family: var(--font-display);
		font-size: 1.8rem;
		line-height: 1;
		color: var(--color-primary);
	}
	
	.entry-month {
		font-size: 0.75rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
	}
	
	.entry-content {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}
	
	.completion-only {
		display: flex;
		align-items: baseline;
		gap: var(--space-sm);
	}
	
	.completion-value {
		font-size: 1.5rem;
		font-weight: 700;
		color: var(--color-accent);
	}
	
	.completion-text {
		color: var(--color-text-muted);
	}
	
	.activities-pills {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
	}
	
	.activity-pill {
		padding: 4px var(--space-sm);
		border-radius: var(--radius-xl);
		border: 1px solid;
		font-size: 0.8rem;
	}
	
	.completion-badge {
		color: var(--color-accent);
		font-weight: 600;
	}
	
	.entry-notes {
		color: var(--color-text-muted);
		font-size: 0.9rem;
		line-height: 1.5;
		white-space: pre-wrap;
	}
	
	@media (max-width: 600px) {
		.profile-info {
			flex-direction: column;
			text-align: center;
		}
		
		.profile-stats {
			justify-content: center;
		}
		
		.day-cell {
			min-height: 35px;
		}
	}
</style>

