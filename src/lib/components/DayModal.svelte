<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	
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
		publicNotes: boolean;
		publicActivities: boolean;
	}
	
	interface UserSettings {
		defaultPublic: boolean;
		defaultPublicNotes: boolean;
		defaultPublicActivities: boolean;
		showCompletionOnly: boolean;
	}
	
	let { 
		date,
		activities,
		entry,
		userSettings,
		onClose
	}: { 
		date: string;
		activities: Activity[];
		entry?: Entry;
		userSettings?: UserSettings | null;
		onClose: () => void;
	} = $props();
	
	// Use entry values if they exist, otherwise fall back to user settings defaults
	let completedActivities = $state<string[]>(entry?.completedActivities || []);
	let notes = $state(entry?.notes || '');
	let isPublic = $state(entry?.isPublic ?? userSettings?.defaultPublic ?? false);
	let publicNotes = $state(entry?.publicNotes ?? userSettings?.defaultPublicNotes ?? false);
	let publicActivities = $state(entry?.publicActivities ?? userSettings?.defaultPublicActivities ?? false);
	let saving = $state(false);
	
	// Filter activities to only show those active on this date
	const activeActivities = $derived(
		activities.filter(activity => {
			// If no startDate, assume activity was always active
			if (!activity.startDate) return true;
			// Activity is active if the date is on or after startDate
			return date >= activity.startDate;
		})
	);
	
	// Check if any completed activities are public (makes this day public)
	const hasPublicActivitiesCompleted = $derived(
		completedActivities.some(actId => {
			const activity = activities.find(a => a._id === actId);
			return activity?.isPublic === true;
		})
	);
	
	// Get list of completed public activities for display
	const completedPublicActivities = $derived(
		completedActivities
			.map(actId => activities.find(a => a._id === actId))
			.filter(a => a?.isPublic === true)
	);
	
	const formattedDate = $derived(() => {
		const d = new Date(date + 'T00:00:00');
		return d.toLocaleDateString('en-US', { 
			weekday: 'long', 
			year: 'numeric', 
			month: 'long', 
			day: 'numeric' 
		});
	});
	
	function toggleActivity(activityId: string) {
		if (completedActivities.includes(activityId)) {
			completedActivities = completedActivities.filter(id => id !== activityId);
		} else {
			completedActivities = [...completedActivities, activityId];
		}
	}
	
	async function save() {
		saving = true;
		try {
			const response = await fetch('/api/entries', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					date,
					completedActivities,
					notes,
					isPublic,
					publicNotes,
					publicActivities
				})
			});
			
			if (response.ok) {
				await invalidateAll();
				onClose();
			}
		} catch (error) {
			console.error('Error saving entry:', error);
		} finally {
			saving = false;
		}
	}
	
	function handleBackdropClick(e: MouseEvent) {
		if (e.target === e.currentTarget) {
			onClose();
		}
	}
	
	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			onClose();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div 
	class="modal-backdrop" 
	onclick={handleBackdropClick} 
	onkeydown={(e) => e.key === 'Enter' && handleBackdropClick(e as unknown as MouseEvent)}
	role="dialog" 
	aria-modal="true" 
	tabindex="-1"
>
	<div class="modal animate-slide-up">
		<div class="modal-header">
			<div>
				<h2>{formattedDate()}</h2>
				<p class="modal-subtitle">Track your progress for this day</p>
			</div>
			<button class="close-btn" onclick={onClose} aria-label="Close modal">
				<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<path d="M18 6L6 18M6 6l12 12"/>
				</svg>
			</button>
		</div>
		
		<div class="modal-content">
			{#if activeActivities.length === 0}
				<div class="empty-state">
					{#if activities.length === 0}
						<p>No activities yet!</p>
						<a href="/activities" class="btn btn-primary">Add Your First Activity</a>
					{:else}
						<p>No activities were active on this date.</p>
						<p class="text-muted">Activities only count from their start date.</p>
					{/if}
				</div>
			{:else}
				<div class="section">
					<h3>Activities</h3>
					<div class="activities-grid">
						{#each activeActivities as activity}
							<button 
								class="activity-toggle"
								class:completed={completedActivities.includes(activity._id)}
								onclick={() => toggleActivity(activity._id)}
								style="--activity-color: {activity.color}"
							>
								<span class="activity-icon">{activity.icon}</span>
								<span class="activity-name">{activity.name}</span>
								<span class="check-mark">
									{#if completedActivities.includes(activity._id)}
										<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
											<path d="M20 6L9 17l-5-5"/>
										</svg>
									{/if}
								</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}
			
			<div class="section">
				<h3>Notes</h3>
				<textarea 
					bind:value={notes}
					placeholder="How was your day? Any reflections..."
					rows="4"
				></textarea>
			</div>
			
			<div class="section">
				<h3>Sharing</h3>
				<div class="sharing-options">
					{#if hasPublicActivitiesCompleted}
						<div class="public-status">
							<span class="public-icon">📢</span>
							<div class="public-info">
								<span class="public-label">This day is public</span>
								<span class="public-description">
									You completed {completedPublicActivities.length} public 
									{completedPublicActivities.length === 1 ? 'activity' : 'activities'}
								</span>
							</div>
						</div>
						
						<label class="toggle-option">
							<input type="checkbox" bind:checked={publicNotes} />
							<span class="toggle-slider"></span>
							<div class="toggle-label">
								<span>Share notes</span>
								<span class="toggle-description">Let others see your notes for this day</span>
							</div>
						</label>
					{:else}
						<div class="private-status">
							<span class="private-icon">🔒</span>
							<div class="private-info">
								<span class="private-label">This day is private</span>
								<span class="private-description">Complete a public activity to share this day</span>
							</div>
						</div>
					{/if}
				</div>
			</div>
		</div>
		
		<div class="modal-footer">
			<button class="btn btn-secondary" onclick={onClose}>Cancel</button>
			<button class="btn btn-primary" onclick={save} disabled={saving}>
				{#if saving}
					Saving...
				{:else}
					Save Entry
				{/if}
			</button>
		</div>
	</div>
</div>

<style>
	.modal-backdrop {
		position: fixed;
		inset: 0;
		background: rgba(0, 0, 0, 0.7);
		backdrop-filter: blur(4px);
		display: flex;
		align-items: center;
		justify-content: center;
		z-index: 1000;
		padding: var(--space-lg);
	}
	
	.modal {
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-xl);
		width: 100%;
		max-width: 600px;
		max-height: 90vh;
		overflow: hidden;
		display: flex;
		flex-direction: column;
	}
	
	.modal-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		padding: var(--space-xl);
		border-bottom: 1px solid var(--color-border-subtle);
	}
	
	.modal-header h2 {
		font-size: 1.5rem;
		margin-bottom: var(--space-xs);
	}
	
	.modal-subtitle {
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}
	
	.close-btn {
		color: var(--color-text-muted);
		padding: var(--space-sm);
		border-radius: var(--radius-sm);
		transition: all 0.2s ease;
	}
	
	.close-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text);
	}
	
	.modal-content {
		padding: var(--space-xl);
		overflow-y: auto;
		flex: 1;
	}
	
	.section {
		margin-bottom: var(--space-xl);
	}
	
	.section:last-child {
		margin-bottom: 0;
	}
	
	.section h3 {
		font-family: var(--font-body);
		font-size: 0.9rem;
		font-weight: 600;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin-bottom: var(--space-md);
	}
	
	.empty-state {
		text-align: center;
		padding: var(--space-xl);
		color: var(--color-text-muted);
	}
	
	.empty-state p {
		margin-bottom: var(--space-lg);
	}
	
	.activities-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: var(--space-sm);
	}
	
	.activity-toggle {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		padding: var(--space-md);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		border: 2px solid var(--color-border);
		transition: all 0.2s ease;
		text-align: left;
	}
	
	.activity-toggle:hover {
		border-color: var(--activity-color);
		background: var(--color-bg-hover);
	}
	
	.activity-toggle.completed {
		border-color: var(--activity-color);
		background: color-mix(in srgb, var(--activity-color) 15%, transparent);
	}
	
	.activity-icon {
		font-size: 1.3rem;
	}
	
	.activity-name {
		flex: 1;
		font-size: 0.9rem;
		font-weight: 500;
		color: var(--color-text);
	}
	
	.check-mark {
		width: 20px;
		height: 20px;
		color: var(--activity-color);
	}
	
	textarea {
		width: 100%;
		resize: vertical;
		min-height: 100px;
	}
	
	.sharing-options {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}
	
	.toggle-option {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		cursor: pointer;
	}
	
	.toggle-option input {
		display: none;
	}
	
	.toggle-slider {
		width: 48px;
		height: 26px;
		background: var(--color-surface);
		border-radius: 13px;
		position: relative;
		transition: background 0.2s ease;
		flex-shrink: 0;
	}
	
	.toggle-slider::after {
		content: '';
		position: absolute;
		top: 3px;
		left: 3px;
		width: 20px;
		height: 20px;
		background: var(--color-text-muted);
		border-radius: 50%;
		transition: all 0.2s ease;
	}
	
	.toggle-option input:checked + .toggle-slider {
		background: var(--color-primary);
	}
	
	.toggle-option input:checked + .toggle-slider::after {
		left: 25px;
		background: white;
	}
	
	.toggle-label {
		display: flex;
		flex-direction: column;
	}
	
	.toggle-description {
		font-size: 0.8rem;
		color: var(--color-text-subtle);
	}
	
	.toggle-option.small {
		font-size: 0.9rem;
	}
	
	.toggle-option.small .toggle-slider {
		width: 40px;
		height: 22px;
	}
	
	.toggle-option.small .toggle-slider::after {
		width: 16px;
		height: 16px;
	}
	
	.toggle-option.small input:checked + .toggle-slider::after {
		left: 21px;
	}
	
	.sub-options {
		margin-left: calc(48px + var(--space-md));
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}
	
	.public-status,
	.private-status {
		display: flex;
		align-items: flex-start;
		gap: var(--space-md);
		padding: var(--space-md);
		border-radius: var(--radius-md);
	}
	
	.public-status {
		background: rgba(var(--color-primary-rgb), 0.1);
		border: 1px solid rgba(var(--color-primary-rgb), 0.2);
	}
	
	.private-status {
		background: var(--color-surface);
		border: 1px solid var(--color-border);
	}
	
	.public-icon,
	.private-icon {
		font-size: 1.5rem;
	}
	
	.public-info,
	.private-info {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	
	.public-label {
		font-weight: 600;
		color: var(--color-primary);
	}
	
	.private-label {
		font-weight: 600;
		color: var(--color-text-muted);
	}
	
	.public-description,
	.private-description {
		font-size: 0.85rem;
		color: var(--color-text-subtle);
	}
	
	.modal-footer {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-md);
		padding: var(--space-lg) var(--space-xl);
		border-top: 1px solid var(--color-border-subtle);
	}
	
	.modal-footer button:disabled {
		opacity: 0.6;
		cursor: not-allowed;
	}
</style>

