<script lang="ts">
	import { page } from '$app/stores';
	import { goto } from '$app/navigation';
	import { signIn } from '@auth/sveltekit/client';
	
	let name = $state('');
	let email = $state('');
	let password = $state('');
	let confirmPassword = $state('');
	let inviteCode = $state('');
	let selectedEmoji = $state('😊');
	let showEmojiPicker = $state(false);
	let isLoading = $state(false);
	let error = $state<string | null>(null);
	let showPassword = $state(false);
	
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
	
	// Check for invite code in URL
	$effect(() => {
		const urlCode = $page.url.searchParams.get('code');
		if (urlCode) {
			inviteCode = urlCode;
		}
	});
	
	function selectEmoji(emoji: string) {
		selectedEmoji = emoji;
		showEmojiPicker = false;
	}
	
	async function handleSignup(e: Event) {
		e.preventDefault();
		error = null;
		
		if (password !== confirmPassword) {
			error = 'Passwords do not match';
			return;
		}
		
		if (password.length < 8) {
			error = 'Password must be at least 8 characters';
			return;
		}
		
		if (!inviteCode.trim()) {
			error = 'Invite code is required';
			return;
		}
		
		isLoading = true;
		
		try {
			const response = await fetch('/api/auth/signup', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					name,
					email,
					password,
					inviteCode: inviteCode.trim().toUpperCase(),
					avatarEmoji: selectedEmoji
				})
			});
			
			const data = await response.json();
			
			if (!response.ok) {
				error = data.error || 'Signup failed';
				return;
			}
			
			// Auto sign in after successful signup
			const signInResult = await signIn('credentials', {
				email,
				password,
				redirect: false
			});
			
			if (signInResult?.error) {
				// Signup succeeded but auto-login failed, redirect to login
				goto('/login?registered=true');
			} else {
				goto('/');
			}
		} catch (err) {
			error = 'An error occurred. Please try again.';
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Sign Up - Trackr</title>
</svelte:head>

<div class="auth-page animate-fade-in">
	<div class="auth-card">
		<div class="auth-header">
			<h1>Join Trackr</h1>
			<p>Start building better habits today</p>
		</div>
		
		{#if error}
			<div class="error-message">
				<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
					<circle cx="12" cy="12" r="10"/>
					<path d="M12 8v4M12 16h.01"/>
				</svg>
				{error}
			</div>
		{/if}
		
		<form onsubmit={handleSignup}>
			<div class="avatar-picker-section">
				<label class="avatar-label">Choose Your Avatar</label>
				<div class="avatar-picker-wrapper">
					<button 
						type="button" 
						class="avatar-preview" 
						onclick={() => showEmojiPicker = !showEmojiPicker}
						aria-label="Select avatar emoji"
					>
						<span class="preview-emoji">{selectedEmoji}</span>
						<span class="change-text">Change</span>
					</button>
					
					{#if showEmojiPicker}
						<div class="emoji-picker">
							<div class="emoji-picker-header">
								<span>Pick an emoji</span>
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
												class:selected={selectedEmoji === emoji}
												onclick={() => selectEmoji(emoji)}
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
				</div>
			</div>
			
			<div class="form-group">
				<label for="name">Full Name</label>
				<input
					type="text"
					id="name"
					bind:value={name}
					placeholder="Your name"
					required
					autocomplete="name"
				/>
			</div>
			
			<div class="form-group">
				<label for="email">Email</label>
				<input
					type="email"
					id="email"
					bind:value={email}
					placeholder="you@example.com"
					required
					autocomplete="email"
				/>
			</div>
			
			<div class="form-group">
				<label for="password">Password</label>
				<div class="password-input">
					<input
						type={showPassword ? 'text' : 'password'}
						id="password"
						bind:value={password}
						placeholder="At least 8 characters"
						required
						minlength="8"
						autocomplete="new-password"
					/>
					<button 
						type="button" 
						class="toggle-password"
						onclick={() => showPassword = !showPassword}
						aria-label={showPassword ? 'Hide password' : 'Show password'}
					>
						{#if showPassword}
							<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/>
								<line x1="1" y1="1" x2="23" y2="23"/>
							</svg>
						{:else}
							<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
								<circle cx="12" cy="12" r="3"/>
							</svg>
						{/if}
					</button>
				</div>
			</div>
			
			<div class="form-group">
				<label for="confirmPassword">Confirm Password</label>
				<input
					type={showPassword ? 'text' : 'password'}
					id="confirmPassword"
					bind:value={confirmPassword}
					placeholder="Repeat your password"
					required
					autocomplete="new-password"
				/>
			</div>
			
			<div class="form-group">
				<label for="inviteCode">
					Invite Code
					<span class="required-badge">Required</span>
				</label>
				<input
					type="text"
					id="inviteCode"
					bind:value={inviteCode}
					placeholder="e.g. ABC123"
					required
					class="invite-input"
					style="text-transform: uppercase;"
				/>
				<span class="field-hint">Get an invite code from an existing member</span>
			</div>
			
			<button type="submit" class="btn btn-primary btn-full" disabled={isLoading}>
				{#if isLoading}
					<span class="spinner"></span>
					Creating account...
				{:else}
					Create Account
				{/if}
			</button>
		</form>
		
		<div class="divider">
			<span>or</span>
		</div>
		
		<button class="btn btn-oauth" onclick={() => signIn('google')}>
			<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
				<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
				<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
				<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
				<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
			</svg>
			Continue with Google
		</button>
		
		<p class="auth-footer">
			Already have an account? <a href="/login">Sign in</a>
		</p>
	</div>
</div>

<style>
	.auth-page {
		min-height: 70vh;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: var(--space-xl);
	}
	
	.auth-card {
		width: 100%;
		max-width: 420px;
		background: var(--color-bg-elevated);
		border: 1px solid var(--color-border-subtle);
		border-radius: var(--radius-xl);
		padding: var(--space-2xl);
	}
	
	.auth-header {
		text-align: center;
		margin-bottom: var(--space-xl);
	}
	
	.auth-header h1 {
		font-size: 1.8rem;
		margin-bottom: var(--space-sm);
	}
	
	.auth-header p {
		color: var(--color-text-muted);
	}
	
	/* Avatar Picker Styles */
	.avatar-picker-section {
		margin-bottom: var(--space-xl);
		text-align: center;
	}
	
	.avatar-label {
		display: block;
		font-size: 0.9rem;
		color: var(--color-text);
		margin-bottom: var(--space-md);
	}
	
	.avatar-picker-wrapper {
		position: relative;
		display: inline-block;
	}
	
	.avatar-preview {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: var(--space-xs);
		padding: var(--space-md);
		background: var(--color-surface);
		border: 2px solid var(--color-border);
		border-radius: var(--radius-lg);
		transition: all 0.2s ease;
		cursor: pointer;
	}
	
	.avatar-preview:hover {
		border-color: var(--color-primary);
		background: var(--color-bg-hover);
	}
	
	.preview-emoji {
		font-size: 3rem;
		line-height: 1;
	}
	
	.change-text {
		font-size: 0.75rem;
		color: var(--color-text-muted);
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	
	.emoji-picker {
		position: absolute;
		top: 100%;
		left: 50%;
		transform: translateX(-50%);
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
	
	.error-message {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		padding: var(--space-md);
		background: rgba(224, 80, 80, 0.1);
		border: 1px solid var(--color-error);
		border-radius: var(--radius-md);
		color: var(--color-error);
		margin-bottom: var(--space-lg);
		font-size: 0.9rem;
	}
	
	.form-group {
		margin-bottom: var(--space-lg);
	}
	
	.form-group label {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		margin-bottom: var(--space-sm);
		font-size: 0.9rem;
		color: var(--color-text);
	}
	
	.required-badge {
		font-size: 0.7rem;
		padding: 2px 6px;
		background: var(--color-primary-subtle);
		color: var(--color-primary);
		border-radius: var(--radius-sm);
	}
	
	.form-group input {
		width: 100%;
		padding: var(--space-md);
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-md);
		color: var(--color-text);
		font-size: 1rem;
		transition: all 0.2s ease;
	}
	
	.form-group input:focus {
		outline: none;
		border-color: var(--color-primary);
		box-shadow: 0 0 0 3px var(--color-primary-subtle);
	}
	
	.form-group input::placeholder {
		color: var(--color-text-subtle);
	}
	
	.password-input {
		position: relative;
	}
	
	.toggle-password {
		position: absolute;
		right: var(--space-md);
		top: 50%;
		transform: translateY(-50%);
		color: var(--color-text-muted);
		padding: var(--space-xs);
		display: flex;
		align-items: center;
		justify-content: center;
	}
	
	.toggle-password:hover {
		color: var(--color-text);
	}
	
	.invite-input {
		font-family: var(--font-mono);
		letter-spacing: 0.1em;
	}
	
	.field-hint {
		display: block;
		margin-top: var(--space-xs);
		font-size: 0.8rem;
		color: var(--color-text-subtle);
	}
	
	.btn-full {
		width: 100%;
		padding: var(--space-md);
		font-size: 1rem;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
	}
	
	.btn-full:disabled {
		opacity: 0.7;
		cursor: not-allowed;
	}
	
	.spinner {
		width: 18px;
		height: 18px;
		border: 2px solid transparent;
		border-top-color: currentColor;
		border-radius: 50%;
		animation: spin 0.8s linear infinite;
	}
	
	@keyframes spin {
		to { transform: rotate(360deg); }
	}
	
	.divider {
		display: flex;
		align-items: center;
		gap: var(--space-md);
		margin: var(--space-xl) 0;
		color: var(--color-text-subtle);
		font-size: 0.85rem;
	}
	
	.divider::before,
	.divider::after {
		content: '';
		flex: 1;
		height: 1px;
		background: var(--color-border-subtle);
	}
	
	.btn-oauth {
		width: 100%;
		padding: var(--space-md);
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		color: var(--color-text);
		display: flex;
		align-items: center;
		justify-content: center;
		gap: var(--space-sm);
		border-radius: var(--radius-md);
		font-size: 0.95rem;
		transition: all 0.2s ease;
	}
	
	.btn-oauth:hover {
		background: var(--color-bg-hover);
		border-color: var(--color-border);
	}
	
	.auth-footer {
		text-align: center;
		margin-top: var(--space-xl);
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}
	
	.auth-footer a {
		color: var(--color-primary);
		font-weight: 500;
	}
	
	.auth-footer a:hover {
		text-decoration: underline;
	}
</style>

