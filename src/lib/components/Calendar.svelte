<script lang="ts">
	interface Activity {
		_id: string;
		name: string;
		color: string;
		icon: string;
		startDate?: string; // YYYY-MM-DD format
		isPublic?: boolean;
	}
	
	interface Entry {
		_id: string;
		date: string;
		completedActivities: string[];
		notes: string;
		isPublic: boolean;
	}
	
	interface AchievementMarker {
		icon: string;
		name: string;
		count: number;
	}
	
	let { 
		activities, 
		entries,
		achievementDates = {},
		onDayClick 
	}: { 
		activities: Activity[]; 
		entries: Entry[];
		achievementDates?: Record<string, AchievementMarker[]>;
		onDayClick: (date: string) => void;
	} = $props();
	
	
	// Determine the initial month to show
	// If today would appear in the first week of next month's calendar, show next month
	function getInitialMonth(): Date {
		const today = new Date();
		const currentYear = today.getFullYear();
		const currentMonth = today.getMonth();
		const currentDay = today.getDate();
		
		// Calculate how many days are in the current month
		const daysInCurrentMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
		
		// Calculate the first day of next month (0 = Sunday, 6 = Saturday)
		const firstDayOfNextMonth = new Date(currentYear, currentMonth + 1, 1).getDay();
		
		// If first day of next month is not Sunday, there will be padding days from current month
		// Those padding days are the last (firstDayOfNextMonth) days of current month
		if (firstDayOfNextMonth > 0) {
			const firstPaddingDay = daysInCurrentMonth - firstDayOfNextMonth + 1;
			
			// If today is one of those padding days, show next month
			if (currentDay >= firstPaddingDay) {
				return new Date(currentYear, currentMonth + 1, 1);
			}
		}
		
		return today;
	}
	
	let currentDate = $state(getInitialMonth());
	
	const year = $derived(currentDate.getFullYear());
	const month = $derived(currentDate.getMonth());
	
	const monthNames = [
		'January', 'February', 'March', 'April', 'May', 'June',
		'July', 'August', 'September', 'October', 'November', 'December'
	];
	
	const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
	
	const calendarDays = $derived.by(() => {
		const firstDay = new Date(year, month, 1);
		const lastDay = new Date(year, month + 1, 0);
		const startPadding = firstDay.getDay();
		const daysInMonth = lastDay.getDate();
		
		const days: { date: Date; isCurrentMonth: boolean; dateStr: string }[] = [];
		
		// Previous month padding
		for (let i = startPadding - 1; i >= 0; i--) {
			const date = new Date(year, month, -i);
			days.push({ 
				date, 
				isCurrentMonth: false,
				dateStr: formatDate(date)
			});
		}
		
		// Current month
		for (let i = 1; i <= daysInMonth; i++) {
			const date = new Date(year, month, i);
			days.push({ 
				date, 
				isCurrentMonth: true,
				dateStr: formatDate(date)
			});
		}
		
		// Next month padding
		const remaining = 42 - days.length;
		for (let i = 1; i <= remaining; i++) {
			const date = new Date(year, month + 1, i);
			days.push({ 
				date, 
				isCurrentMonth: false,
				dateStr: formatDate(date)
			});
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
	
	function isFuture(date: Date): boolean {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const checkDate = new Date(date);
		checkDate.setHours(0, 0, 0, 0);
		return checkDate > today;
	}
	
	function handleDayClick(dateStr: string, date: Date) {
		if (!isFuture(date)) {
			onDayClick(dateStr);
		}
	}
	
	function getEntryForDate(dateStr: string): Entry | undefined {
		return entries.find(e => e.date === dateStr);
	}
	
	// Check if an entry has any completed public activities
	function hasCompletedPublicActivity(entry: Entry | undefined): boolean {
		if (!entry || !entry.completedActivities || entry.completedActivities.length === 0) {
			return false;
		}
		
		// Check if any of the completed activities are public
		return entry.completedActivities.some(activityId => {
			const activity = activities.find(a => a._id === activityId);
			return activity?.isPublic === true;
		});
	}
	
	// Get activities that were active on a specific date
	function getActiveActivitiesForDate(dateStr: string): Activity[] {
		return activities.filter(activity => {
			// If no startDate, assume activity was always active
			if (!activity.startDate) return true;
			// Activity is active if the date is on or after startDate
			return dateStr >= activity.startDate;
		});
	}
	
	function getCompletionPercentage(entry: Entry | undefined, dateStr: string): number {
		const activeActivities = getActiveActivitiesForDate(dateStr);
		if (!entry || activeActivities.length === 0) return 0;
		
		// Only count completed activities that were active on this date
		const activeCompletedCount = entry.completedActivities.filter(actId => 
			activeActivities.some(a => a._id === actId)
		).length;
		
		return (activeCompletedCount / activeActivities.length) * 100;
	}
	
	function getAchievementsForDate(dateStr: string): AchievementMarker[] {
		return achievementDates[dateStr] || [];
	}
	
	// Generate ring segments for multi-colored activity wheel
	function getActivityRingSegments(entry: Entry | undefined, dateStr: string): { color: string; completed: boolean; dasharray: string; dashoffset: number }[] {
		const activeActivities = getActiveActivitiesForDate(dateStr);
		if (!entry || activeActivities.length === 0) return [];
		
		const segmentSize = 100 / activeActivities.length;
		const completedSet = new Set(entry.completedActivities);
		
		return activeActivities.map((activity, index) => {
			const isCompleted = completedSet.has(activity._id);
			// Calculate dashoffset: start at 25 (top of circle) and offset by segment position
			const dashoffset = 25 - (index * segmentSize);
			
			return {
				color: isCompleted ? activity.color : 'var(--color-border)',
				completed: isCompleted,
				dasharray: `${segmentSize - 1} ${100 - segmentSize + 1}`, // Small gap between segments
				dashoffset
			};
		});
	}
	
	function isInTodaysWeek(date: Date): boolean {
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const checkDate = new Date(date);
		checkDate.setHours(0, 0, 0, 0);
		
		// Get the start of today's week (Sunday)
		const weekStart = new Date(today);
		weekStart.setDate(today.getDate() - today.getDay());
		
		// Get the end of today's week (Saturday)
		const weekEnd = new Date(weekStart);
		weekEnd.setDate(weekStart.getDate() + 6);
		
		return checkDate >= weekStart && checkDate <= weekEnd;
	}
	
	function prevMonth() {
		currentDate = new Date(year, month - 1, 1);
	}
	
	function nextMonth() {
		currentDate = new Date(year, month + 1, 1);
	}
	
	function goToToday() {
		currentDate = new Date();
	}
</script>

<div class="calendar card">
	<div class="calendar-header">
		<button class="nav-btn" onclick={prevMonth} aria-label="Previous month">
			<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<path d="M15 18l-6-6 6-6"/>
			</svg>
		</button>
		
		<div class="month-display">
			<h2>{monthNames[month]} {year}</h2>
			<button class="today-btn btn btn-ghost" onclick={goToToday}>Today</button>
		</div>
		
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
			{@const completion = getCompletionPercentage(entry, dateStr)}
			{@const future = isFuture(date)}
			{@const achievements = getAchievementsForDate(dateStr)}
			{@const inTodaysWeek = isInTodaysWeek(date)}
			{@const isPublicDay = hasCompletedPublicActivity(entry)}
			<button 
				class="day-cell"
				class:other-month={!isCurrentMonth && !inTodaysWeek}
				class:today={isToday(date)}
				class:has-entry={entry}
				class:has-notes={entry?.notes}
				class:is-public={isPublicDay}
				class:is-future={future}
				class:has-achievement={achievements.length > 0}
				disabled={future}
				onclick={() => handleDayClick(dateStr, date)}
			>
				<span class="day-number">{date.getDate()}</span>
				
				{#if achievements.length > 0}
					{@const totalCount = achievements.reduce((sum, a) => sum + (a.count || 1), 0)}
					<span 
						class="achievement-marker" 
						title={achievements.map(a => a.count > 1 ? `${a.name} x${a.count}` : a.name).join(', ')}
					>
						{achievements[0].icon}{#if totalCount > 1}<span class="achievement-count">×{totalCount}</span>{/if}
					</span>
				{/if}
				
				{#if entry && getActiveActivitiesForDate(dateStr).length > 0}
					{@const segments = getActivityRingSegments(entry, dateStr)}
					<div class="completion-ring">
						<svg viewBox="0 0 36 36">
							<!-- Background ring -->
							<circle
								cx="18" cy="18" r="15.5"
								fill="none"
								stroke="var(--color-surface)"
								stroke-width="3"
							/>
							<!-- Activity segments -->
							{#each segments as segment}
								<circle
									cx="18" cy="18" r="15.5"
									fill="none"
									stroke={segment.color}
									stroke-width="3"
									stroke-dasharray={segment.dasharray}
									stroke-dashoffset={segment.dashoffset}
									class:completed-segment={segment.completed}
								/>
							{/each}
						</svg>
					</div>
				{/if}
				
				{#if entry?.notes}
					<span class="note-indicator">📝</span>
				{/if}
				
				{#if isPublicDay}
					<span class="public-indicator">📢</span>
				{/if}
			</button>
		{/each}
	</div>
	
	{#if activities.length > 0}
		<div class="calendar-legend">
			<div class="legend-item">
				<span class="legend-dot completed"></span>
				<span>Completed</span>
			</div>
			<div class="legend-item">
				<span class="legend-dot partial"></span>
				<span>Partial</span>
			</div>
			<div class="legend-item">
				<span class="legend-icon">📝</span>
				<span>Has Notes</span>
			</div>
			<div class="legend-item">
				<span class="legend-icon">📢</span>
				<span>Public</span>
			</div>
		</div>
	{/if}
</div>

<style>
	.calendar {
		background: var(--color-bg-elevated);
	}
	
	.calendar-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-bottom: var(--space-xl);
	}
	
	.month-display {
		display: flex;
		align-items: center;
		gap: var(--space-md);
	}
	
	.month-display h2 {
		font-size: 1.8rem;
	}
	
	.header-actions {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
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
	}
	
	.nav-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text);
	}
	
	.today-btn {
		font-size: 0.85rem;
	}
	
	.calendar-grid {
		display: grid;
		grid-template-columns: repeat(7, 1fr);
		gap: var(--space-xs);
	}
	
	.day-header {
		text-align: center;
		padding: var(--space-sm);
		font-size: 0.8rem;
		font-weight: 600;
		color: var(--color-text-subtle);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	
	.day-cell {
		aspect-ratio: 1;
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-md);
		background: var(--color-surface);
		border: 1px solid transparent;
		transition: all 0.2s ease;
		min-height: 80px;
	}
	
	.day-cell:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border);
		transform: scale(1.02);
	}
	
	.day-cell.other-month {
		opacity: 0.4;
	}
	
	.day-cell.today {
		border: 2px solid var(--color-primary);
		background: var(--color-primary-subtle);
	}
	
	.day-cell.has-entry {
		background: var(--color-accent-subtle);
	}
	
	.day-number {
		font-size: 1.1rem;
		font-weight: 600;
		z-index: 1;
		color: var(--color-text);
	}
	
	.day-cell.is-future {
		opacity: 0.35;
		cursor: not-allowed;
	}
	
	.day-cell.is-future:hover {
		transform: none;
		background: var(--color-surface);
		border-color: transparent;
	}
	
	.day-cell.is-future .day-number {
		color: var(--color-text-subtle);
	}
	
	.day-cell.has-achievement {
		box-shadow: 0 0 0 2px var(--color-warning, #fbbf24), 0 0 8px var(--color-warning, #fbbf24);
	}
	
	.achievement-marker {
		position: absolute;
		top: 2px;
		right: 2px;
		font-size: 0.75rem;
		z-index: 2;
		animation: pulse-glow 2s ease-in-out infinite;
		display: flex;
		align-items: center;
		gap: 1px;
	}
	
	.achievement-count {
		font-size: 0.55rem;
		font-weight: 700;
		color: var(--color-warning);
		font-family: var(--font-mono);
	}
	
	@keyframes pulse-glow {
		0%, 100% { transform: scale(1); opacity: 1; }
		50% { transform: scale(1.15); opacity: 0.9; }
	}
	
	.completion-ring {
		position: absolute;
		inset: 6px;
		pointer-events: none;
	}
	
	.completion-ring svg {
		width: 100%;
		height: 100%;
		transform: rotate(-90deg);
	}
	
	.completion-ring circle.completed-segment {
		filter: drop-shadow(0 0 2px currentColor);
	}
	
	.note-indicator,
	.public-indicator {
		position: absolute;
		font-size: 0.7rem;
	}
	
	.note-indicator {
		bottom: 4px;
		left: 4px;
	}
	
	.public-indicator {
		bottom: 4px;
		right: 4px;
	}
	
	.calendar-legend {
		display: flex;
		justify-content: center;
		gap: var(--space-xl);
		margin-top: var(--space-xl);
		padding-top: var(--space-lg);
		border-top: 1px solid var(--color-border-subtle);
	}
	
	.legend-item {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}
	
	.legend-dot {
		width: 12px;
		height: 12px;
		border-radius: 50%;
	}
	
	.legend-dot.completed {
		background: var(--color-accent);
	}
	
	.legend-dot.partial {
		background: linear-gradient(90deg, var(--color-accent) 50%, var(--color-surface) 50%);
	}
	
	.legend-icon {
		font-size: 0.9rem;
	}
	
	@media (max-width: 600px) {
		.day-cell {
			min-height: 50px;
		}
		
		.completion-ring {
			inset: 2px;
		}
		
		.note-indicator,
		.public-indicator {
			font-size: 0.5rem;
		}
		
		.calendar-legend {
			flex-wrap: wrap;
			gap: var(--space-md);
		}
	}
	
</style>

