<script lang="ts">
	import { page } from '$app/stores';
	import { signIn } from '@auth/sveltekit/client';
	import { invalidateAll } from '$app/navigation';
	
	let { data } = $props();
	
	const session = $derived($page.data.session);
	
	let defaultPublic = $state(data.settings?.defaultPublic ?? false);
	let defaultPublicNotes = $state(data.settings?.defaultPublicNotes ?? false);
	let defaultPublicActivities = $state(data.settings?.defaultPublicActivities ?? false);
	let showCompletionOnly = $state(data.settings?.showCompletionOnly ?? false);
	let defaultActivityPublic = $state(data.settings?.defaultActivityPublic ?? false);
	let saving = $state(false);
	let saved = $state(false);
	let copiedCode = $state(false);
	let copiedLink = $state(false);
	let showEmojiPicker = $state(false);
	let savingEmoji = $state(false);
	
	// Emoji options organized by category
	const emojiCategories = [
		{
			name: 'Faces',
			emojis: ['😊', '😎', '🤓', '😄', '🥳', '😇', '🤩', '😏', '🙂', '😌', '🤗', '😋']
		},
		{
			name: 'Animals',
			emojis: ['🐱', '🐶', '🦊', '🐼', '🐨', '🦁', '🐯', '🐻', '🐸', '🦄', '🐙', '🦋']
		},
		{
			name: 'Nature',
			emojis: ['🌸', '🌺', '🌻', '🌴', '🌈', '⭐', '🌙', '☀️', '🔥', '💧', '🍀', '🌵']
		},
		{
			name: 'Food',
			emojis: ['🍕', '🍔', '🍟', '🌮', '🍣', '🍩', '🍪', '🎂', '🍓', '🍎', '🥑', '☕']
		},
		{
			name: 'Activities',
			emojis: ['⚽', '🏀', '🎮', '🎨', '🎸', '📚', '💻', '🎯', '🏆', '🎪', '🎭', '🎬']
		},
		{
			name: 'Objects',
			emojis: ['💎', '🎈', '🎁', '🔮', '💡', '🎀', '🧩', '🎲', '🪄', '🛸', '🚀', '⚡']
		}
	];
	
	// Check if user image is an emoji
	const userAvatar = $derived(() => {
		const image = session?.user?.image;
		if (!image) return { type: 'placeholder', value: null };
		if (image.startsWith('emoji:')) {
			return { type: 'emoji', value: image.replace('emoji:', '') };
		}
		return { type: 'image', value: image };
	});
	
	// Check if user can change emoji (only for non-OAuth users or those with emoji avatars)
	const canChangeEmoji = $derived(() => {
		const avatar = userAvatar();
		return avatar.type === 'emoji' || avatar.type === 'placeholder';
	});
	
	async function selectEmoji(emoji: string) {
		savingEmoji = true;
		try {
			const response = await fetch('/api/profile/avatar', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ avatarEmoji: emoji })
			});
			
			if (response.ok) {
				showEmojiPicker = false;
				// Invalidate all data to refresh session from server
				await invalidateAll();
			}
		} catch (error) {
			console.error('Error updating avatar:', error);
		} finally {
			savingEmoji = false;
		}
	}
	
	function copyInviteCode() {
		if (data.profile?.inviteCode) {
			navigator.clipboard.writeText(data.profile.inviteCode);
			copiedCode = true;
			setTimeout(() => copiedCode = false, 2000);
		}
	}
	
	function copyInviteLink() {
		if (data.profile?.inviteCode) {
			const link = `${window.location.origin}/signup?code=${data.profile.inviteCode}`;
			navigator.clipboard.writeText(link);
			copiedLink = true;
			setTimeout(() => copiedLink = false, 2000);
		}
	}
	
	async function saveSettings() {
		saving = true;
		saved = false;
		
		try {
			const response = await fetch('/api/settings', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					defaultPublic,
					defaultPublicNotes,
					defaultPublicActivities,
					showCompletionOnly,
					defaultActivityPublic
				})
			});
			
			if (response.ok) {
				saved = true;
				await invalidateAll();
				setTimeout(() => saved = false, 3000);
			}
		} catch (error) {
			console.error('Error saving settings:', error);
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Settings - Trackr</title>
</svelte:head>

{#if session?.user}
	<div class="settings-page animate-fade-in">
		<div class="page-header">
			<div>
				<h1>Settings</h1>
				<p class="subtitle">Customize your Trackr experience</p>
			</div>
		</div>
		
		<div class="settings-sections">
			<section class="settings-section card">
				<h2>
					<span class="section-icon">👤</span>
					Account
				</h2>
				<div class="account-info">
					<div class="avatar-section">
						{#if canChangeEmoji()}
							<button 
								type="button"
								class="avatar-change-btn"
								onclick={() => showEmojiPicker = !showEmojiPicker}
								disabled={savingEmoji}
							>
								{#if userAvatar().type === 'emoji'}
									<span class="account-avatar account-avatar-emoji">{userAvatar().value}</span>
								{:else}
									<span class="account-avatar account-avatar-emoji">😊</span>
								{/if}
								<span class="avatar-edit-badge">
									<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
										<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
										<path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
									</svg>
								</span>
							</button>
							
							{#if showEmojiPicker}
								<div class="emoji-picker-dropdown">
									<div class="emoji-picker-header">
										<span>Choose your avatar</span>
										<button 
											type="button" 
											class="close-picker" 
											onclick={() => showEmojiPicker = false}
											aria-label="Close emoji picker"
										>
											<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
												<path d="M18 6L6 18M6 6l12 12"/>
											</svg>
										</button>
									</div>
									{#each emojiCategories as category}
										<div class="emoji-category">
											<span class="category-name">{category.name}</span>
											<div class="emoji-grid">
												{#each category.emojis as emoji}
													<button 
														type="button"
														class="emoji-btn"
														class:selected={userAvatar().value === emoji}
														onclick={() => selectEmoji(emoji)}
														disabled={savingEmoji}
														aria-label="Select {emoji}"
													>
														{emoji}
													</button>
												{/each}
											</div>
										</div>
									{/each}
								</div>
							{/if}
						{:else}
							<img 
								src={userAvatar().value || 'https://via.placeholder.com/64'} 
								alt={session.user.name || 'User'}
								class="account-avatar"
							/>
						{/if}
					</div>
					<div class="account-details">
						<span class="account-name">{session.user.name}</span>
						<span class="account-email">{session.user.email}</span>
						{#if canChangeEmoji()}
							<span class="avatar-hint">Click avatar to change</span>
						{/if}
					</div>
				</div>
				
				{#if data.profile?.invitedBy}
					<div class="invited-by">
						<span class="invited-label">Invited by</span>
						<span class="inviter-name">{data.profile.inviterName || data.profile.invitedBy}</span>
					</div>
				{/if}
			</section>
			
			<section class="settings-section card">
				<h2>
					<span class="section-icon">🔗</span>
					Invite Friends
				</h2>
				<p class="section-description">
					Share your invite code with friends so they can join Trackr. Each code can be used up to 5 times.
				</p>
				
				{#if data.profile?.inviteCode}
					<div class="invite-code-box">
						<div class="invite-code-display">
							<span class="invite-label">Your Invite Code</span>
							<div class="invite-code-value">
								<code>{data.profile.inviteCode}</code>
								<button 
									class="btn btn-ghost copy-btn" 
									onclick={copyInviteCode}
									title="Copy code"
								>
									{#if copiedCode}
										<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<path d="M20 6L9 17l-5-5"/>
										</svg>
									{:else}
										<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
											<rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
											<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
										</svg>
									{/if}
								</button>
							</div>
						</div>
						
						<div class="invite-uses">
							<span class="uses-count">{data.profile.inviteUsesRemaining}</span>
							<span class="uses-label">uses remaining</span>
						</div>
					</div>
					
					<button class="btn btn-secondary invite-link-btn" onclick={copyInviteLink}>
						{#if copiedLink}
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M20 6L9 17l-5-5"/>
							</svg>
							Link Copied!
						{:else}
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/>
								<path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>
							</svg>
							Copy Invite Link
						{/if}
					</button>
				{/if}
				
				{#if data.profile?.invitees && data.profile.invitees.length > 0}
					<div class="invitees-section">
						<h3>People You've Invited</h3>
						<div class="invitees-list">
							{#each data.profile.invitees as invitee}
								<div class="invitee-card">
									<div class="invitee-avatar">
										{invitee.name?.charAt(0)?.toUpperCase() || '?'}
									</div>
									<div class="invitee-info">
										<span class="invitee-name">{invitee.name}</span>
										<span class="invitee-date">
											Joined {new Date(invitee.joinedAt).toLocaleDateString()}
										</span>
									</div>
								</div>
							{/each}
						</div>
						
						{#if data.profile.invitees.length >= 5}
							<div class="recruiter-badge">
								<span class="recruiter-icon">🎖️</span>
								<span>Recruiter Status Achieved!</span>
							</div>
						{/if}
					</div>
				{/if}
			</section>
			
			<section class="settings-section card">
				<h2>
					<span class="section-icon">🔒</span>
					Default Privacy Settings
				</h2>
				<p class="section-description">
					These settings will be applied by default when you create new day entries.
					You can always override them for individual days.
				</p>
				
				<div class="settings-list">
					<label class="setting-item">
						<div class="setting-info">
							<span class="setting-name">Make entries public by default</span>
							<span class="setting-description">New day entries will be shared with the community</span>
						</div>
						<div class="toggle-wrapper">
							<input type="checkbox" bind:checked={defaultPublic} />
							<span class="toggle-slider"></span>
						</div>
					</label>
					
					{#if defaultPublic}
						<div class="sub-settings animate-fade-in">
							<label class="setting-item">
								<div class="setting-info">
									<span class="setting-name">Show completed activities</span>
									<span class="setting-description">Others can see which activities you completed</span>
								</div>
								<div class="toggle-wrapper">
									<input type="checkbox" bind:checked={defaultPublicActivities} />
									<span class="toggle-slider"></span>
								</div>
							</label>
							
							<label class="setting-item">
								<div class="setting-info">
									<span class="setting-name">Show notes</span>
									<span class="setting-description">Others can read your daily notes</span>
								</div>
								<div class="toggle-wrapper">
									<input type="checkbox" bind:checked={defaultPublicNotes} />
									<span class="toggle-slider"></span>
								</div>
							</label>
						</div>
					{/if}
				</div>
			</section>
			
			<section class="settings-section card">
				<h2>
					<span class="section-icon">📊</span>
					Community Display
				</h2>
				<p class="section-description">
					Control how your progress appears to others in the community.
				</p>
				
				<div class="settings-list">
					<label class="setting-item">
						<div class="setting-info">
							<span class="setting-name">Show completion percentage only</span>
							<span class="setting-description">Hide your specific activities but show your daily completion rate (e.g., "80% complete")</span>
						</div>
						<div class="toggle-wrapper">
							<input type="checkbox" bind:checked={showCompletionOnly} />
							<span class="toggle-slider"></span>
						</div>
					</label>
				</div>
			</section>
			
			<section class="settings-section card">
				<h2>
					<span class="section-icon">🎯</span>
					Activity Privacy
				</h2>
				<p class="section-description">
					Control how new activities are shared. Public activities show progress on your profile.
				</p>
				
				<div class="settings-list">
					<label class="setting-item">
						<div class="setting-info">
							<span class="setting-name">Make new activities public by default</span>
							<span class="setting-description">When you create a new activity, it will be visible on your profile with completion stats</span>
						</div>
						<div class="toggle-wrapper">
							<input type="checkbox" bind:checked={defaultActivityPublic} />
							<span class="toggle-slider"></span>
						</div>
					</label>
				</div>
			</section>
			
			<div class="save-section">
				<button class="btn btn-primary" onclick={saveSettings} disabled={saving}>
					{#if saving}
						Saving...
					{:else if saved}
						✓ Saved!
					{:else}
						Save Settings
					{/if}
				</button>
			</div>
		</div>
	</div>
{:else}
	<div class="auth-required animate-fade-in">
		<h2>Sign in to access settings</h2>
		<p>You need to be signed in to manage your settings.</p>
		<button class="btn btn-primary" onclick={() => signIn('google')}>
			Sign in with Google
		</button>
	</div>
{/if}

<style>
	.settings-page {
		display: flex;
		flex-direction: column;
		gap: var(--space-xl);
		max-width: 700px;
		margin: 0 auto;
	}
	
	.page-header h1 {
		margin-bottom: var(--space-sm);
	}
	
	.subtitle {
		color: var(--color-text-muted);
		font-size: 1.1rem;
	}
	
	.settings-sections {
		display: flex;
		flex-direction: column;
		gap: var(--space-lg);
	}
	
	.settings-section {
		padding: var(--space-xl);
	}
	
	.settings-section h2 {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		font-size: 1.3rem;
		margin-bottom: var(--space-md);
	}
	
	.section-icon {
		font-size: 1.5rem;
	}
	
	.section-description {
		color: var(--color-text-muted);
		font-size: 0.95rem;
		margin-bottom: var(--space-lg);
		line-height: 1.6;
	}
	
	.account-info {
		display: flex;
		align-items: center;
		gap: var(--space-lg);
		padding: var(--space-md);
		background: var(--color-surface);
		border-radius: var(--radius-md);
	}
	
	.account-avatar {
		width: 64px;
		height: 64px;
		border-radius: 50%;
		border: 3px solid var(--color-border);
	}
	
	.account-avatar-emoji {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-bg-elevated);
		font-size: 2.5rem;
		flex-shrink: 0;
	}
	
	.avatar-section {
		position: relative;
	}
	
	.avatar-change-btn {
		position: relative;
		cursor: pointer;
		border-radius: 50%;
		transition: all 0.2s ease;
	}
	
	.avatar-change-btn:hover {
		transform: scale(1.05);
	}
	
	.avatar-change-btn:hover .account-avatar {
		border-color: var(--color-primary);
	}
	
	.avatar-edit-badge {
		position: absolute;
		bottom: 0;
		right: 0;
		width: 24px;
		height: 24px;
		background: var(--color-primary);
		color: white;
		border-radius: 50%;
		display: flex;
		align-items: center;
		justify-content: center;
		border: 2px solid var(--color-bg-elevated);
	}
	
	.avatar-hint {
		font-size: 0.75rem;
		color: var(--color-text-subtle);
		margin-top: var(--space-xs);
	}
	
	.emoji-picker-dropdown {
		position: absolute;
		top: 100%;
		left: 0;
		margin-top: var(--space-sm);
		width: 320px;
		max-height: 350px;
		overflow-y: auto;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-lg);
		z-index: 100;
		padding: var(--space-md);
	}
	
	.emoji-picker-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding-bottom: var(--space-sm);
		margin-bottom: var(--space-md);
		border-bottom: 1px solid var(--color-border-subtle);
		font-weight: 500;
		color: var(--color-text);
	}
	
	.close-picker {
		padding: var(--space-xs);
		color: var(--color-text-muted);
		border-radius: var(--radius-sm);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.close-picker:hover {
		background: var(--color-bg-hover);
		color: var(--color-text);
	}
	
	.emoji-category {
		margin-bottom: var(--space-md);
	}
	
	.category-name {
		display: block;
		font-size: 0.7rem;
		font-weight: 600;
		color: var(--color-text-subtle);
		text-transform: uppercase;
		letter-spacing: 0.05em;
		margin-bottom: var(--space-sm);
	}
	
	.emoji-grid {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: var(--space-xs);
	}
	
	.emoji-btn {
		width: 40px;
		height: 40px;
		display: flex;
		align-items: center;
		justify-content: center;
		font-size: 1.4rem;
		border-radius: var(--radius-md);
		transition: all 0.15s ease;
		background: transparent;
	}
	
	.emoji-btn:hover {
		background: var(--color-bg-hover);
		transform: scale(1.15);
	}
	
	.emoji-btn.selected {
		background: var(--color-primary-subtle);
		box-shadow: 0 0 0 2px var(--color-primary);
	}
	
	.emoji-btn:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}
	
	.account-details {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.account-name {
		font-weight: 600;
		font-size: 1.1rem;
	}
	
	.account-email {
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}
	
	.settings-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-md);
	}
	
	.setting-item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-lg);
		padding: var(--space-md);
		background: var(--color-surface);
		border-radius: var(--radius-md);
		cursor: pointer;
		transition: background 0.2s ease;
	}
	
	.setting-item:hover {
		background: var(--color-bg-hover);
	}
	
	.setting-info {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.setting-name {
		font-weight: 500;
		color: var(--color-text);
	}
	
	.setting-description {
		font-size: 0.85rem;
		color: var(--color-text-muted);
	}
	
	.toggle-wrapper {
		position: relative;
		flex-shrink: 0;
	}
	
	.toggle-wrapper input {
		position: absolute;
		opacity: 0;
		width: 0;
		height: 0;
	}
	
	.toggle-slider {
		display: block;
		width: 48px;
		height: 26px;
		background: var(--color-border);
		border-radius: 13px;
		position: relative;
		transition: background 0.2s ease;
		cursor: pointer;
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
	
	.toggle-wrapper input:checked + .toggle-slider {
		background: var(--color-primary);
	}
	
	.toggle-wrapper input:checked + .toggle-slider::after {
		left: 25px;
		background: white;
	}
	
	.sub-settings {
		margin-left: var(--space-lg);
		padding-left: var(--space-lg);
		border-left: 2px solid var(--color-border-subtle);
	}
	
	.save-section {
		display: flex;
		justify-content: flex-end;
		padding-top: var(--space-md);
	}
	
	.save-section button {
		min-width: 150px;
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
	
	/* Invite Section Styles */
	.invited-by {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		margin-top: var(--space-lg);
		padding: var(--space-md);
		background: var(--color-primary-subtle);
		border-radius: var(--radius-md);
		font-size: 0.9rem;
	}
	
	.invited-label {
		color: var(--color-text-muted);
	}
	
	.inviter-name {
		color: var(--color-primary);
		font-weight: 500;
	}
	
	.invite-code-box {
		display: flex;
		align-items: center;
		justify-content: space-between;
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		padding: var(--space-lg);
		margin-bottom: var(--space-md);
	}
	
	.invite-code-display {
		display: flex;
		flex-direction: column;
		gap: var(--space-xs);
	}
	
	.invite-label {
		font-size: 0.8rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	
	.invite-code-value {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
	}
	
	.invite-code-value code {
		font-family: var(--font-mono);
		font-size: 1.4rem;
		font-weight: 600;
		color: var(--color-primary);
		letter-spacing: 0.15em;
	}
	
	.copy-btn {
		padding: var(--space-xs);
		color: var(--color-text-muted);
	}
	
	.copy-btn:hover {
		color: var(--color-primary);
	}
	
	.invite-uses {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 2px;
	}
	
	.uses-count {
		font-family: var(--font-display);
		font-size: 2rem;
		color: var(--color-accent);
	}
	
	.uses-label {
		font-size: 0.75rem;
		color: var(--color-text-muted);
	}
	
	.btn-secondary {
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		color: var(--color-text);
	}
	
	.btn-secondary:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-primary);
	}
	
	.invite-link-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
		width: 100%;
		padding: var(--space-md);
	}
	
	.invitees-section {
		margin-top: var(--space-xl);
		padding-top: var(--space-lg);
		border-top: 1px solid var(--color-border-subtle);
	}
	
	.invitees-section h3 {
		font-size: 1rem;
		color: var(--color-text);
		margin-bottom: var(--space-md);
	}
	
	.invitees-list {
		display: flex;
		flex-direction: column;
		gap: var(--space-sm);
	}
	
	.invitee-card {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		padding: var(--space-md);
		background: var(--color-surface);
		border-radius: var(--radius-md);
	}
	
	.invitee-avatar {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		background: var(--color-primary-subtle);
		color: var(--color-primary);
		display: flex;
		align-items: center;
		justify-content: center;
		font-weight: 600;
		font-size: 1.1rem;
	}
	
	.invitee-info {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}
	
	.invitee-name {
		font-weight: 500;
		color: var(--color-text);
	}
	
	.invitee-date {
		font-size: 0.8rem;
		color: var(--color-text-muted);
	}
	
	.recruiter-badge {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
		margin-top: var(--space-lg);
		padding: var(--space-md);
		background: linear-gradient(135deg, var(--color-accent-subtle), var(--color-primary-subtle));
		border: 1px solid var(--color-accent);
		border-radius: var(--radius-md);
		color: var(--color-accent);
		font-weight: 600;
	}
	
	.recruiter-icon {
		font-size: 1.3rem;
	}
</style>

