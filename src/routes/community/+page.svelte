<script lang="ts">
	import { page } from '$app/stores';
	import { signIn } from '@auth/sveltekit/client';
	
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
	
	function formatDate(dateStr: string): string {
		const date = new Date(dateStr + 'T00:00:00');
		return date.toLocaleDateString('en-US', {
			weekday: 'short',
			month: 'short',
			day: 'numeric'
		});
	}
	
	function formatRelativeDate(dateInput: string | Date): string {
		let date: Date;
		if (typeof dateInput === 'string') {
			date = new Date(dateInput + 'T00:00:00');
		} else {
			date = new Date(dateInput);
		}
		
		const now = new Date();
		const diffMs = now.getTime() - date.getTime();
		const diffMins = Math.floor(diffMs / (1000 * 60));
		const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
		const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
		
		if (diffMins < 60) return diffMins <= 1 ? 'Just now' : `${diffMins}m ago`;
		if (diffHours < 24) return `${diffHours}h ago`;
		if (diffDays === 0) return 'Today';
		if (diffDays === 1) return 'Yesterday';
		if (diffDays < 7) return `${diffDays} days ago`;
		return typeof dateInput === 'string' ? formatDate(dateInput) : date.toLocaleDateString();
	}
</script>

<svelte:head>
	<title>Community - Trackr</title>
</svelte:head>

{#if session?.user}
	<div class="community-page animate-fade-in">
		<div class="page-header">
			<div>
				<h1>Community</h1>
				<p class="subtitle">See what others are tracking and get inspired</p>
			</div>
		</div>
		
		{#if data.streakLeaders && data.streakLeaders.length > 0}
			<div class="leaderboard card">
				<div class="leaderboard-header">
					<span class="trophy">🏆</span>
					<h3>100% Streak Champions</h3>
				</div>
				<div class="leaderboard-list">
					{#each data.streakLeaders as leader, index}
						{@const leaderAvatar = parseAvatar(leader.userImage)}
						<a href="/profile/{encodeURIComponent(leader.userId)}" class="leader-row" class:gold={index === 0} class:silver={index === 1} class:bronze={index === 2}>
							<span class="rank">
								{#if index === 0}🥇{:else if index === 1}🥈{:else if index === 2}🥉{:else}{index + 1}{/if}
							</span>
							{#if leaderAvatar.type === 'emoji'}
								<span class="leader-avatar leader-avatar-emoji">{leaderAvatar.value}</span>
							{:else}
								<img 
									src={leaderAvatar.value || 'https://via.placeholder.com/32'} 
									alt={leader.userName}
									class="leader-avatar"
								/>
							{/if}
							<span class="leader-name">{leader.userName}</span>
							<div class="streak-badge">
								<span class="streak-fire">🔥</span>
								<span class="streak-count">{leader.streak}</span>
								<span class="streak-label">day{leader.streak !== 1 ? 's' : ''}</span>
							</div>
						</a>
					{/each}
				</div>
			</div>
		{/if}
		
		{#if data.recentAchievements && data.recentAchievements.length > 0}
			<div class="achievements-feed card">
				<div class="achievements-feed-header">
					<span class="achievements-icon">🎖️</span>
					<h3>Recent Achievements</h3>
				</div>
				<div class="achievements-list">
					{#each data.recentAchievements as achievement}
						<a href="/profile/{encodeURIComponent(achievement.userId)}" class="achievement-feed-item">
							<div class="achievement-earned-icon">{achievement.icon}</div>
							<div class="achievement-feed-content">
								<div class="achievement-feed-title">
									<span class="achievement-user">{achievement.userName}</span>
									<span class="achievement-earned-text">earned</span>
									<span class="achievement-earned-name">{achievement.name}</span>
								</div>
								<div class="achievement-feed-meta">
									<span class="times-earned">×{achievement.timesEarned}</span>
									<span class="earned-time">{formatRelativeDate(achievement.earnedAt)}</span>
								</div>
							</div>
						</a>
					{/each}
				</div>
			</div>
		{/if}
		
		{#if data.newActivities && data.newActivities.length > 0}
			<div class="new-activities-feed card">
				<div class="new-activities-header">
					<span class="new-activities-icon">🎯</span>
					<h3>New Activities Started</h3>
				</div>
				<div class="new-activities-list">
					{#each data.newActivities as activity}
						{@const activityAvatar = parseAvatar(activity.userImage)}
						<a href="/profile/{encodeURIComponent(activity.userId)}" class="new-activity-item">
							{#if activityAvatar.type === 'emoji'}
								<span class="new-activity-avatar new-activity-avatar-emoji">{activityAvatar.value}</span>
							{:else}
								<img 
									src={activityAvatar.value || 'https://via.placeholder.com/32'} 
									alt={activity.userName}
									class="new-activity-avatar"
								/>
							{/if}
							<div class="new-activity-content">
								<div class="new-activity-title">
									<span class="new-activity-user">{activity.userName}</span>
									<span class="new-activity-text">started tracking</span>
								</div>
								<div class="new-activity-badge" style="background: {activity.color}20; border-color: {activity.color}">
									<span class="new-activity-icon">{activity.icon}</span>
									<span class="new-activity-name">{activity.name}</span>
								</div>
							</div>
							<span class="new-activity-time">{formatRelativeDate(activity.createdAt)}</span>
						</a>
					{/each}
				</div>
			</div>
		{/if}
		
		{#if data.publicEntries?.length === 0}
			<div class="empty-state card">
				<div class="empty-icon">👥</div>
				<h3>No public entries yet</h3>
				<p>Be the first to share your progress! Mark a day as public in your calendar.</p>
			</div>
		{:else}
			<h2 class="section-title">Recent Activity</h2>
			<div class="entries-grid">
				{#each data.publicEntries as entry}
					{@const entryAvatar = parseAvatar(entry.userImage)}
					<div class="entry-card card animate-slide-up" style="animation-delay: {data.publicEntries.indexOf(entry) * 50}ms">
						<div class="entry-header">
							<a href="/profile/{encodeURIComponent(entry.userId)}" class="user-info">
								{#if entryAvatar.type === 'emoji'}
									<span class="user-avatar user-avatar-emoji">{entryAvatar.value}</span>
								{:else}
									<img 
										src={entryAvatar.value || 'https://via.placeholder.com/40'} 
										alt={entry.userName || 'User'}
										class="user-avatar"
									/>
								{/if}
								<div class="user-details">
									<span class="user-name">{entry.userName || 'Anonymous'}</span>
									<span class="entry-date">{formatRelativeDate(entry.date)}</span>
								</div>
							</a>
						</div>
						
						{#if entry.showCompletionOnly}
							<div class="completion-display">
								<div class="completion-circle" style="--percentage: {entry.completionPercentage}">
									<svg viewBox="0 0 36 36">
										<circle
											cx="18" cy="18" r="15.5"
											fill="none"
											stroke="var(--color-border)"
											stroke-width="3"
										/>
										<circle
											cx="18" cy="18" r="15.5"
											fill="none"
											stroke="var(--color-accent)"
											stroke-width="3"
											stroke-dasharray="{entry.completionPercentage} {100 - entry.completionPercentage}"
											stroke-dashoffset="25"
											stroke-linecap="round"
										/>
									</svg>
									<span class="completion-value">{entry.completionPercentage}%</span>
								</div>
								<div class="completion-text">
									<span class="completion-label">Daily Completion</span>
									<span class="completion-detail">{entry.completedCount} of {entry.totalActivities} activities</span>
								</div>
							</div>
						{:else if entry.publicActivities && entry.activities?.length > 0}
							<div class="entry-activities">
								<div class="activities-header">
									<span class="section-label">Completed</span>
									<span class="activity-count">{entry.activities.length} {entry.activities.length === 1 ? 'activity' : 'activities'}</span>
								</div>
								<div class="activities-list">
									{#each entry.activities as activity}
										<div class="activity-pill" style="background: {activity.color}20; border-color: {activity.color}">
											<span class="pill-icon">{activity.icon}</span>
											<span class="pill-name">{activity.name}</span>
										</div>
									{/each}
								</div>
							</div>
						{/if}
						
						{#if entry.publicNotes && entry.notes}
							<div class="entry-notes">
								<span class="section-label">Notes</span>
								<p class="notes-content">{entry.notes}</p>
							</div>
						{/if}
						
						{#if !entry.showCompletionOnly && !entry.publicActivities && !entry.publicNotes}
							<div class="entry-minimal">
								<span class="check-icon">✓</span>
								<span>Made progress on {formatRelativeDate(entry.date)}</span>
							</div>
						{/if}
					</div>
				{/each}
			</div>
		{/if}
	</div>
{:else}
	<div class="auth-required animate-fade-in">
		<h2>Join the community</h2>
		<p>Sign in to see what others are tracking and share your own progress.</p>
		<button class="btn btn-primary" onclick={() => signIn('google')}>
			Sign in with Google
		</button>
	</div>
{/if}

<style>
	.community-page {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
	}
	
	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
	}
	
	.page-header h1 {
		margin-bottom: var(--space-sm);
	}
	
	.subtitle {
		color: var(--color-text-muted);
		font-size: 1.1rem;
	}
	
	.section-title {
		font-size: 1.3rem;
		margin-top: var(--space-md);
	}
	
	/* Leaderboard Styles */
	.leaderboard {
		background: linear-gradient(135deg, var(--color-bg-elevated) 0%, rgba(224, 120, 80, 0.08) 100%);
		border: 1px solid var(--color-primary);
	}
	
	.leaderboard-header {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		margin-bottom: var(--space-lg);
		padding-bottom: var(--space-md);
		border-bottom: 1px solid var(--color-border-subtle);
	}
	
	.leaderboard-header .trophy {
		font-size: 2rem;
	}
	
	.leaderboard-header h3 {
		font-family: var(--font-display);
		font-size: 1.4rem;
		margin: 0;
	}
	
	.leaderboard-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}
	
	.leader-row {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-md);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		transition: all 0.2s ease;
		text-decoration: none;
		color: inherit;
	}
	
	.leader-row:hover {
		background: var(--color-bg-hover);
		transform: translateX(4px);
	}
	
	.leader-row:hover .leader-name {
		color: var(--color-primary);
	}
	
	.leader-row.gold {
		background: linear-gradient(90deg, rgba(255, 215, 0, 0.15) 0%, var(--color-surface) 100%);
		border: 1px solid rgba(255, 215, 0, 0.3);
	}
	
	.leader-row.silver {
		background: linear-gradient(90deg, rgba(192, 192, 192, 0.12) 0%, var(--color-surface) 100%);
		border: 1px solid rgba(192, 192, 192, 0.2);
	}
	
	.leader-row.bronze {
		background: linear-gradient(90deg, rgba(205, 127, 50, 0.12) 0%, var(--color-surface) 100%);
		border: 1px solid rgba(205, 127, 50, 0.2);
	}
	
	.rank {
		font-size: 1.2rem;
		width: 32px;
		text-align: center;
	}
	
	.leader-avatar {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		border: 2px solid var(--color-border);
	}
	
	.leader-avatar-emoji {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-surface);
		font-size: 1.2rem;
	}
	
	.leader-name {
		flex: 1;
		font-weight: 500;
	}
	
	.streak-badge {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		background: var(--color-primary-subtle);
		padding: var(--space-xs) var(--space-md);
		border-radius: var(--radius-xl);
	}
	
	.streak-fire {
		font-size: 1rem;
	}
	
	.streak-count {
		font-weight: 700;
		color: var(--color-primary);
		font-size: 1.1rem;
	}
	
	.streak-label {
		font-size: 0.8rem;
		color: var(--color-text-muted);
	}
	
	/* Achievements Feed */
	.achievements-feed {
		background: linear-gradient(135deg, var(--color-bg-elevated) 0%, rgba(224, 168, 80, 0.08) 100%);
		border: 1px solid var(--color-warning);
	}
	
	.achievements-feed-header {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		margin-bottom: var(--space-lg);
		padding-bottom: var(--space-md);
		border-bottom: 1px solid var(--color-border-subtle);
	}
	
	.achievements-icon {
		font-size: 1.8rem;
	}
	
	.achievements-feed-header h3 {
		font-family: var(--font-display);
		font-size: 1.3rem;
		margin: 0;
	}
	
	.achievements-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}
	
	.achievement-feed-item {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-md);
		background: var(--color-surface);
		border-radius: var(--radius-md);
		text-decoration: none;
		color: inherit;
		transition: all 0.2s ease;
	}
	
	.achievement-feed-item:hover {
		background: var(--color-bg-hover);
		transform: translateX(4px);
	}
	
	.achievement-feed-item:hover .achievement-user {
		color: var(--color-primary);
	}
	
	.achievement-earned-icon {
		font-size: 2rem;
		flex-shrink: 0;
	}
	
	.achievement-feed-content {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: 4px;
	}
	
	.achievement-feed-title {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		flex-wrap: wrap;
	}
	
	.achievement-user {
		font-weight: 600;
		color: var(--color-text);
		transition: color 0.2s ease;
	}
	
	.achievement-earned-text {
		color: var(--color-text-muted);
	}
	
	.achievement-earned-name {
		font-weight: 600;
		color: var(--color-warning);
	}
	
	.achievement-feed-meta {
		display: flex;
		align-items: center;
		gap: var(--space-md);
	}
	
	.times-earned {
		font-family: var(--font-mono);
		font-size: 0.8rem;
		font-weight: 700;
		color: var(--color-accent);
		background: var(--color-accent-subtle);
		padding: 2px var(--space-sm);
		border-radius: var(--radius-sm);
	}
	
	.earned-time {
		font-size: 0.8rem;
		color: var(--color-text-subtle);
	}
	
	/* New Activities Feed */
	.new-activities-feed {
		background: linear-gradient(135deg, var(--color-bg-elevated) 0%, rgba(80, 144, 224, 0.08) 100%);
		border: 1px solid var(--color-primary);
	}
	
	.new-activities-header {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		margin-bottom: var(--space-lg);
		padding-bottom: var(--space-md);
		border-bottom: 1px solid var(--color-border-subtle);
	}
	
	.new-activities-icon {
		font-size: 1.8rem;
	}
	
	.new-activities-header h3 {
		font-family: var(--font-display);
		font-size: 1.3rem;
		margin: 0;
	}
	
	.new-activities-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}
	
	.new-activity-item {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-md);
		border-radius: var(--radius-md);
		transition: background 0.2s ease;
		text-decoration: none;
	}
	
	.new-activity-item:hover {
		background: var(--color-bg-hover);
	}
	
	.new-activity-avatar {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		border: 2px solid var(--color-border);
		flex-shrink: 0;
	}
	
	.new-activity-avatar-emoji {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-surface);
		font-size: 1.2rem;
	}
	
	.new-activity-content {
		flex: 1;
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.new-activity-title {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
	}
	
	.new-activity-user {
		font-weight: 600;
		color: var(--color-text);
	}
	
	.new-activity-text {
		color: var(--color-text-muted);
	}
	
	.new-activity-badge {
		display: inline-flex;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs) var(--space-sm);
		border-radius: var(--radius-md);
		border: 1px solid;
		width: fit-content;
	}
	
	.new-activity-icon {
		font-size: 0.9rem;
	}
	
	.new-activity-name {
		font-weight: 500;
		font-size: 0.9rem;
		color: var(--color-text);
	}
	
	.new-activity-time {
		font-size: 0.8rem;
		color: var(--color-text-subtle);
		flex-shrink: 0;
	}
	
	.entries-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
		gap: var(--space-lg);
	}
	
	.entry-card {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
		transition: all 0.3s ease;
	}
	
	.entry-card:hover {
		transform: translateY(-2px);
		box-shadow: var(--shadow-md);
	}
	
	.entry-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	
	.user-info {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		text-decoration: none;
		color: inherit;
		transition: all 0.2s ease;
	}
	
	.user-info:hover .user-name {
		color: var(--color-primary);
	}
	
	.user-info:hover .user-avatar {
		border-color: var(--color-primary);
	}
	
	.user-avatar {
		width: 44px;
		height: 44px;
		border-radius: 50%;
		border: 2px solid var(--color-border);
	}
	
	.user-avatar-emoji {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-surface);
		font-size: 1.5rem;
	}
	
	.user-details {
		display: flex;
		flex-direction: column;
	}
	
	.user-name {
		font-weight: 600;
		font-size: 0.95rem;
	}
	
	.entry-date {
		color: var(--color-text-subtle);
		font-size: 0.85rem;
	}
	
	.section-label {
		font-size: 0.75rem;
		font-weight: 600;
		color: var(--color-text-subtle);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	
	.entry-activities {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}
	
	.activities-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	
	.activity-count {
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}
	
	.activities-list {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-sm);
	}
	
	.activity-pill {
		display: flex;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-xs) var(--space-sm);
		border-radius: var(--radius-xl);
		border: 1px solid;
		font-size: 0.85rem;
	}
	
	.pill-icon {
		font-size: 0.9rem;
	}
	
	.pill-name {
		font-weight: 500;
	}
	
	.entry-notes {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
		padding-top: var(--space-md);
		border-top: 1px solid var(--color-border-subtle);
	}
	
	.notes-content {
		color: var(--color-text-muted);
		font-size: 0.95rem;
		line-height: 1.6;
		white-space: pre-wrap;
	}
	
	.entry-minimal {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		color: var(--color-accent);
		font-size: 0.95rem;
	}
	
	.check-icon {
		width: 24px;
		height: 24px;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-accent-subtle);
		border-radius: 50%;
		font-size: 0.85rem;
	}
	
	.empty-state {
		text-align: center;
		padding: var(--space-3xl);
	}
	
	.empty-icon {
		font-size: 3rem;
		margin-bottom: var(--space-lg);
	}
	
	.empty-state h3 {
		font-size: 1.5rem;
		margin-bottom: var(--space-sm);
	}
	
	.empty-state p {
		color: var(--color-text-muted);
	}
	
	.auth-required {
		text-align: center;
		padding: var(--space-3xl);
	}
	
	.auth-required h2 {
		margin-bottom: var(--space-md);
	}
	
	.auth-required p {
		color: var(--color-text-muted);
		margin-bottom: var(--space-xl);
	}
	
	/* Completion Display Styles */
	.completion-display {
		display: flex;
		align-items: center;
		gap: var(--space-lg);
		padding: var(--space-md);
		background: var(--color-accent-subtle);
		border-radius: var(--radius-md);
	}
	
	.completion-circle {
		position: relative;
		width: 64px;
		height: 64px;
		flex-shrink: 0;
	}
	
	.completion-circle svg {
		width: 100%;
		height: 100%;
		transform: rotate(-90deg);
	}
	
	.completion-value {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 700;
		font-size: 1rem;
		color: var(--color-accent);
	}
	
	.completion-text {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.completion-label {
		font-weight: 600;
		color: var(--color-text);
	}
	
	.completion-detail {
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}
	
	@media (max-width: 600px) {
		.entries-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

