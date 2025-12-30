<script lang="ts">
	import { page } from '$app/stores';
	import { invalidateAll } from '$app/navigation';
	import { signIn } from '@auth/sveltekit/client';
	
	let { data } = $props();
	
	const session = $derived($page.data.session);
	
	let showAddForm = $state(false);
	let editingActivity = $state<any>(null);
	
	let newName = $state('');
	let newIcon = $state('📌');
	let newColor = $state('#e07850');
	let newAllowedDaysOff = $state(0);
	let newStartDate = $state(new Date().toISOString().split('T')[0]); // Default to today
	let newIsPublic = $state(data.settings?.defaultActivityPublic ?? false);
	let saving = $state(false);
	
	const presetColors = [
		'#e07850', '#7ab893', '#e0a850', '#5090e0', '#b070d0',
		'#e05050', '#50c080', '#d0a060', '#6080c0', '#c06080'
	];
	
	const presetIcons = [
		'📌', '🏃', '💪', '📚', '🧘', '💊', '🚰', '🍎', '✍️', '🎯',
		'💤', '🧹', '🎨', '🎸', '🧠', '🌱', '☀️', '🌙', '💻', '📝'
	];
	
	async function addActivity() {
		if (!newName.trim()) return;
		
		saving = true;
		try {
			const response = await fetch('/api/activities', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name: newName.trim(),
					color: newColor,
					icon: newIcon,
					allowedDaysOff: newAllowedDaysOff,
					startDate: newStartDate,
					isPublic: newIsPublic
				})
			});
			
			if (response.ok) {
				newName = '';
				newIcon = '📌';
				newColor = '#e07850';
				newAllowedDaysOff = 0;
				newStartDate = new Date().toISOString().split('T')[0];
				newIsPublic = false;
				showAddForm = false;
				await invalidateAll();
			}
		} catch (error) {
			console.error('Error adding activity:', error);
		} finally {
			saving = false;
		}
	}
	
	async function updateActivity() {
		if (!editingActivity || !editingActivity.name.trim()) return;
		
		saving = true;
		try {
			const response = await fetch('/api/activities', {
				method: 'PUT',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(editingActivity)
			});
			
			if (response.ok) {
				editingActivity = null;
				await invalidateAll();
			}
		} catch (error) {
			console.error('Error updating activity:', error);
		} finally {
			saving = false;
		}
	}
	
	async function deleteActivity(id: string) {
		if (!confirm('Are you sure you want to delete this activity? This will remove it from all your entries.')) {
			return;
		}
		
		try {
			const response = await fetch(`/api/activities?id=${id}`, {
				method: 'DELETE'
			});
			
			if (response.ok) {
				await invalidateAll();
			}
		} catch (error) {
			console.error('Error deleting activity:', error);
		}
	}
</script>

<svelte:head>
	<title>Activities - Trackr</title>
</svelte:head>

{#if session?.user}
	<div class="activities-page animate-fade-in">
		<div class="page-header">
			<div>
				<h1>Your Activities</h1>
				<p class="subtitle">Create and manage the habits you want to track</p>
			</div>
			<button class="btn btn-primary" onclick={() => showAddForm = !showAddForm}>
				{#if showAddForm}
					Cancel
				{:else}
					<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
						<path d="M12 5v14M5 12h14"/>
					</svg>
					Add Activity
				{/if}
			</button>
		</div>
		
		{#if showAddForm}
			<div class="add-form card animate-slide-up">
				<h3>New Activity</h3>
				<div class="form-grid">
					<div class="form-group">
						<label for="name">Name</label>
						<input 
							id="name"
							type="text" 
							bind:value={newName}
							placeholder="e.g., Morning Run, Read 30 min"
						/>
					</div>
					
					<div class="form-group">
						<span class="field-label">Icon</span>
						<div class="icon-picker" role="group" aria-label="Icon selection">
							{#each presetIcons as icon}
								<button 
									class="icon-option"
									class:selected={newIcon === icon}
									onclick={() => newIcon = icon}
								>
									{icon}
								</button>
							{/each}
						</div>
					</div>
					
					<div class="form-group">
						<span class="field-label">Color</span>
						<div class="color-picker" role="group" aria-label="Color selection">
							{#each presetColors as color}
								<button 
									class="color-option"
									class:selected={newColor === color}
									style="background: {color}"
									onclick={() => newColor = color}
								>
									{#if newColor === color}
										<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
											<path d="M20 6L9 17l-5-5"/>
										</svg>
									{/if}
								</button>
							{/each}
							<input 
								type="color" 
								bind:value={newColor}
								class="color-input"
							/>
						</div>
					</div>
					
					<div class="form-group full-width">
						<label for="daysOff">Allowed Days Off Per Week</label>
						<div class="days-off-selector">
							{#each [0, 1, 2, 3, 4, 5, 6] as days}
								<button 
									type="button"
									class="days-off-option"
									class:selected={newAllowedDaysOff === days}
									onclick={() => newAllowedDaysOff = days}
								>
									{days}
								</button>
							{/each}
						</div>
						<p class="field-hint">
							{#if newAllowedDaysOff === 0}
								Must complete every day to maintain streak
							{:else if newAllowedDaysOff === 7}
								No requirement (won't affect streak)
							{:else}
								Can skip up to {newAllowedDaysOff} day{newAllowedDaysOff > 1 ? 's' : ''} per week and keep streak
							{/if}
						</p>
					</div>
					
					<div class="form-group full-width">
						<label for="startDate">Start Date</label>
						<input 
							type="date" 
							id="startDate"
							bind:value={newStartDate}
							class="date-input"
						/>
						<p class="field-hint">
							Activity won't count towards completion or streaks before this date
						</p>
					</div>
					
					<div class="form-group full-width">
						<label class="toggle-label">
							<input 
								type="checkbox" 
								bind:checked={newIsPublic}
								class="toggle-input"
							/>
							<span class="toggle-switch"></span>
							<span class="toggle-text">Share publicly</span>
						</label>
						<p class="field-hint">
							{#if newIsPublic}
								Others can see this activity and your progress on your profile
							{:else}
								This activity is private and won't appear on your public profile
							{/if}
						</p>
					</div>
					
					<div class="form-preview">
						<span class="field-label">Preview</span>
						<div class="preview-card" style="border-color: {newColor}">
							<span class="preview-icon">{newIcon}</span>
							<span class="preview-name">{newName || 'Activity Name'}</span>
							{#if newAllowedDaysOff > 0}
								<span class="preview-days-off">{newAllowedDaysOff}d off/wk</span>
							{/if}
						</div>
					</div>
				</div>
				
				<div class="form-actions">
					<button class="btn btn-secondary" onclick={() => showAddForm = false}>
						Cancel
					</button>
					<button class="btn btn-primary" onclick={addActivity} disabled={saving || !newName.trim()}>
						{saving ? 'Adding...' : 'Add Activity'}
					</button>
				</div>
			</div>
		{/if}
		
		<div class="activities-list">
			{#if data.activities?.length === 0}
				<div class="empty-state card">
					<div class="empty-icon">📋</div>
					<h3>No activities yet</h3>
					<p>Start by adding your first activity to track!</p>
					<button class="btn btn-primary" onclick={() => showAddForm = true}>
						Add Your First Activity
					</button>
				</div>
			{:else}
				{#each data.activities as activity}
					<div class="activity-card card" style="--activity-color: {activity.color}">
						{#if editingActivity?._id === activity._id}
							<div class="edit-form animate-fade-in">
								<input 
									type="text" 
									bind:value={editingActivity.name}
									class="edit-name"
								/>
								<div class="edit-options">
									<div class="icon-picker small">
										{#each presetIcons as icon}
											<button 
												class="icon-option"
												class:selected={editingActivity.icon === icon}
												onclick={() => editingActivity.icon = icon}
											>
												{icon}
											</button>
										{/each}
									</div>
									<div class="color-picker small">
										{#each presetColors as color}
											<button 
												class="color-option"
												class:selected={editingActivity.color === color}
												style="background: {color}"
												onclick={() => editingActivity.color = color}
											>
												{#if editingActivity.color === color}
													<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3">
														<path d="M20 6L9 17l-5-5"/>
													</svg>
												{/if}
											</button>
										{/each}
									</div>
								</div>
								<div class="edit-days-off">
									<span class="edit-label">Days off/week:</span>
									<div class="days-off-selector small">
										{#each [0, 1, 2, 3, 4, 5, 6] as days}
											<button 
												type="button"
												class="days-off-option"
												class:selected={(editingActivity.allowedDaysOff ?? 0) === days}
												onclick={() => editingActivity.allowedDaysOff = days}
											>
												{days}
											</button>
										{/each}
									</div>
								</div>
								<div class="edit-start-date">
									<span class="edit-label">Start date:</span>
									<input 
										type="date" 
										bind:value={editingActivity.startDate}
										class="date-input small"
									/>
								</div>
								<div class="edit-public">
									<label class="toggle-label small">
										<input 
											type="checkbox" 
											bind:checked={editingActivity.isPublic}
											class="toggle-input"
										/>
										<span class="toggle-switch small"></span>
										<span class="toggle-text">Public</span>
									</label>
								</div>
								<div class="edit-actions">
									<button class="btn btn-ghost" onclick={() => editingActivity = null}>
										Cancel
									</button>
									<button class="btn btn-primary" onclick={updateActivity} disabled={saving}>
										{saving ? 'Saving...' : 'Save'}
									</button>
								</div>
							</div>
						{:else}
							<div class="activity-content">
								<span class="activity-icon">{activity.icon}</span>
								<div class="activity-info">
									<span class="activity-name">{activity.name}</span>
									<div class="activity-meta">
										<span class="days-completed-badge">
											✅ {activity.daysCompleted || 0} day{(activity.daysCompleted || 0) !== 1 ? 's' : ''}
										</span>
										{#if activity.longestStreak > 0}
											<span class="streak-badge">
												🔥 {activity.longestStreak} day streak 
											</span>
										{/if}
										{#if activity.allowedDaysOff > 0}
											<span class="days-off-badge">
												{activity.allowedDaysOff}d off/wk
											</span>
										{/if}
										{#if activity.startDate}
											<span class="start-date-badge">
												📅 {new Date(activity.startDate + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
											</span>
										{/if}
										{#if activity.isPublic}
											<span class="public-badge">📢 Public</span>
										{:else}
											<span class="private-badge">🔒 Private</span>
										{/if}
									</div>
								</div>
							</div>
							<div class="activity-actions">
								<button 
									class="action-btn"
									onclick={() => editingActivity = { ...activity }}
									title="Edit"
								>
									<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
										<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
									</svg>
								</button>
								<button 
									class="action-btn delete"
									onclick={() => deleteActivity(activity._id)}
									title="Delete"
								>
									<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
									</svg>
								</button>
							</div>
						{/if}
					</div>
				{/each}
			{/if}
		</div>
	</div>
{:else}
	<div class="auth-required animate-fade-in">
		<h2>Sign in to manage activities</h2>
		<p>You need to be signed in to create and track activities.</p>
		<button class="btn btn-primary" onclick={() => signIn('google')}>
			Sign in with Google
		</button>
	</div>
{/if}

<style>
	.activities-page {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
	}
	
	.page-header {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		flex-wrap: wrap;
		gap: var(--space-lg);
	}
	
	.page-header h1 {
		margin-bottom: var(--space-sm);
	}
	
	.subtitle {
		color: var(--color-text-muted);
		font-size: 1.1rem;
	}
	
	.add-form {
		padding: var(--space-xl);
	}
	
	.add-form h3 {
		margin-bottom: var(--space-lg);
	}
	
	.form-grid {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: var(--space-lg);
	}
	
	.form-group {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}
	
	.form-group label,
	.field-label {
		font-size: 0.85rem;
		font-weight: 600;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	
	.icon-picker {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
	}
	
	.icon-picker.small {
		gap: 2px;
	}
	
	.icon-option {
		width: 36px;
		height: 36px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		font-size: 1.2rem;
		transition: all 0.2s ease;
	}
	
	.icon-picker.small .icon-option {
		width: 28px;
		height: 28px;
		font-size: 0.9rem;
	}
	
	.icon-option:hover {
		background: var(--color-bg-hover);
	}
	
	.icon-option.selected {
		background: var(--color-primary-subtle);
		box-shadow: 0 0 0 2px var(--color-primary);
	}
	
	.color-picker {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-xs);
		align-items: center;
	}
	
	.color-picker.small {
		gap: 2px;
	}
	
	.color-option {
		width: 28px;
		height: 28px;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		transition: transform 0.2s ease;
	}
	
	.color-picker.small .color-option {
		width: 22px;
		height: 22px;
	}
	
	.color-option:hover {
		transform: scale(1.1);
	}
	
	.color-option.selected {
		box-shadow: 0 0 0 3px var(--color-bg), 0 0 0 5px currentColor;
	}
	
	.color-input {
		width: 28px;
		height: 28px;
		padding: 0;
		border: none;
		border-radius: 50%;
		cursor: pointer;
		background: transparent;
	}
	
	.color-input::-webkit-color-swatch-wrapper {
		padding: 0;
	}
	
	.color-input::-webkit-color-swatch {
		border: 2px dashed var(--color-border);
		border-radius: 50%;
	}
	
	.form-preview {
		grid-column: 1 / -1;
	}
	
	.preview-card {
		display: inline-flex;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-md) var(--space-lg);
		background: var(--color-surface);
		border: 2px solid;
		border-radius: var(--radius-md);
	}
	
	.preview-icon {
		font-size: 1.5rem;
	}
	
	.preview-name {
		font-weight: 500;
	}
	
	.preview-days-off {
		font-size: 0.75rem;
		color: var(--color-text-muted);
		background: var(--color-surface);
		padding: var(--space-xs) var(--space-sm);
		border-radius: var(--radius-sm);
	}
	
	.form-group.full-width {
		grid-column: 1 / -1;
	}
	
	.days-off-selector {
		display: flex;
		gap: var(--space-xs);
		margin-top: var(--space-sm);
	}
	
	.days-off-selector.small {
		margin-top: 0;
	}
	
	.days-off-option {
		width: 40px;
		height: 40px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-sm);
		background: var(--color-surface);
		color: var(--color-text-muted);
		font-weight: 600;
		transition: all 0.2s ease;
	}
	
	.days-off-selector.small .days-off-option {
		width: 32px;
		height: 32px;
		font-size: 0.85rem;
	}
	
	.days-off-option:hover {
		background: var(--color-bg-hover);
		color: var(--color-text);
	}
	
	.days-off-option.selected {
		background: var(--color-primary);
		color: white;
	}
	
	.field-hint {
		font-size: 0.85rem;
		color: var(--color-text-subtle);
		margin-top: var(--space-sm);
		font-style: italic;
	}
	
	.form-actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-md);
		margin-top: var(--space-lg);
		padding-top: var(--space-lg);
		border-top: 1px solid var(--color-border-subtle);
	}
	
	.activities-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}
	
	.activity-card {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: var(--space-lg);
		border-left: 4px solid var(--activity-color);
		transition: all 0.2s ease;
	}
	
	.activity-card:hover {
		border-color: var(--activity-color);
	}
	
	.activity-content {
		display: flex;
		align-items: center;
		gap: var(--space-md);
	}
	
	.activity-icon {
		font-size: 1.5rem;
	}
	
	.activity-info {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.activity-name {
		font-size: 1.1rem;
		font-weight: 500;
	}
	
	.activity-meta {
		display: flex;
		gap: var(--space-sm);
		flex-wrap: wrap;
	}
	
	.days-off-badge,
	.start-date-badge,
	.days-completed-badge,
	.public-badge,
	.private-badge {
		font-size: 0.75rem;
		color: var(--color-text-muted);
		background: var(--color-surface);
		padding: 2px var(--space-sm);
		border-radius: var(--radius-sm);
		width: fit-content;
	}
	
	.days-completed-badge {
		color: var(--color-accent);
		background: var(--color-accent-subtle);
	}
	
	.streak-badge {
		color: var(--color-warning);
		background: rgba(251, 191, 36, 0.15);
	}
	
	.public-badge {
		color: var(--color-primary);
		background: rgba(var(--color-primary-rgb), 0.1);
	}
	
	.private-badge {
		color: var(--color-text-muted);
		background: var(--color-surface);
	}
	
	/* Toggle switch styles */
	.toggle-label {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		cursor: pointer;
	}
	
	.toggle-label.small {
		font-size: 0.85rem;
	}
	
	.toggle-input {
		display: none;
	}
	
	.toggle-switch {
		width: 44px;
		height: 24px;
		background: var(--color-border);
		border-radius: 12px;
		position: relative;
		transition: background 0.2s ease;
	}
	
	.toggle-switch.small {
		width: 36px;
		height: 20px;
		border-radius: 10px;
	}
	
	.toggle-switch::after {
		content: '';
		position: absolute;
		width: 20px;
		height: 20px;
		background: white;
		border-radius: 50%;
		top: 2px;
		left: 2px;
		transition: transform 0.2s ease;
	}
	
	.toggle-switch.small::after {
		width: 16px;
		height: 16px;
	}
	
	.toggle-input:checked + .toggle-switch {
		background: var(--color-accent);
	}
	
	.toggle-input:checked + .toggle-switch::after {
		transform: translateX(20px);
	}
	
	.toggle-input:checked + .toggle-switch.small::after {
		transform: translateX(16px);
	}
	
	.toggle-text {
		color: var(--color-text);
	}
	
	.edit-public {
		display: flex;
		align-items: center;
	}
	
	.date-input {
		padding: var(--space-sm) var(--space-md);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		background: var(--color-surface);
		color: var(--color-text);
		font-size: 0.9rem;
	}
	
	.date-input.small {
		padding: var(--space-xs) var(--space-sm);
		font-size: 0.8rem;
	}
	
	.edit-start-date {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.edit-days-off {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		flex-wrap: wrap;
	}
	
	.edit-label {
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}
	
	.activity-actions {
		display: flex;
		gap: var(--space-sm);
	}
	
	.action-btn {
		width: 36px;
		height: 36px;
		display: flex;
		align-items: center;
		justify-content: center;
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		transition: all 0.2s ease;
	}
	
	.action-btn:hover {
		background: var(--color-bg-hover);
		color: var(--color-text);
	}
	
	.action-btn.delete:hover {
		background: rgba(224, 80, 80, 0.15);
		color: var(--color-error);
	}
	
	.edit-form {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}
	
	.edit-name {
		font-size: 1.1rem;
		font-weight: 500;
	}
	
	.edit-options {
		display: flex;
		gap: var(--space-lg);
		flex-wrap: wrap;
	}
	
	.edit-actions {
		display: flex;
		justify-content: flex-end;
		gap: var(--space-sm);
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
		margin-bottom: var(--space-xl);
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
	
	@media (max-width: 600px) {
		.form-grid {
			grid-template-columns: 1fr;
		}
	}
</style>

