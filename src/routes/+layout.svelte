<script lang="ts">
	import '../app.css';
	import { page } from '$app/stores';
	import { signIn, signOut } from '@auth/sveltekit/client';

	let { children } = $props();
	
	const session = $derived($page.data.session);
	
	// Check if user image is an emoji
	const userAvatar = $derived(() => {
		const image = session?.user?.image;
		if (!image) return { type: 'placeholder', value: null };
		if (image.startsWith('emoji:')) {
			return { type: 'emoji', value: image.replace('emoji:', '') };
		}
		return { type: 'image', value: image };
	});
</script>

<div class="app">
	<header>
		<div class="header-content">
			<a href="/" class="logo">
				<span class="logo-icon">◉</span>
				<span class="logo-text">Trackr</span>
			</a>
			
			<nav>
				{#if session?.user}
					<a href="/" class="nav-link" class:active={$page.url.pathname === '/'}>
						Calendar
					</a>
					<a href="/activities" class="nav-link" class:active={$page.url.pathname === '/activities'}>
						Activities
					</a>
					<a href="/community" class="nav-link" class:active={$page.url.pathname === '/community'}>
						Community
					</a>
				{/if}
			</nav>
			
			<div class="header-actions">
				{#if session?.user}
					<div class="user-menu">
						<a href="/settings" class="avatar-link" title="Settings">
							{#if userAvatar().type === 'emoji'}
								<span class="avatar avatar-emoji">{userAvatar().value}</span>
							{:else}
								<img 
									src={userAvatar().value || 'https://via.placeholder.com/32'} 
									alt={session.user.name || 'User'} 
									class="avatar"
								/>
							{/if}
						</a>
						<span class="user-name">{session.user.name}</span>
						<a href="/settings" class="btn btn-ghost settings-btn" title="Settings">
							<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
								<circle cx="12" cy="12" r="3"/>
								<path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
							</svg>
						</a>
						<button class="btn btn-ghost" onclick={() => signOut()}>
							Sign Out
						</button>
					</div>
				{:else}
					<div class="auth-links">
						<a href="/login" class="btn btn-ghost">Sign In</a>
						<a href="/signup" class="btn btn-primary">Sign Up</a>
					</div>
				{/if}
			</div>
		</div>
	</header>
	
	<main>
		{@render children()}
	</main>
</div>

<style>
	.app {
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}
	
	header {
		position: sticky;
		top: 0;
		z-index: 100;
		background: rgba(26, 24, 21, 0.85);
		backdrop-filter: blur(12px);
		border-bottom: 1px solid var(--color-border-subtle);
	}
	
	.header-content {
		max-width: 1400px;
		margin: 0 auto;
		padding: var(--space-md) var(--space-xl);
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--space-xl);
	}
	
	.logo {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
		color: var(--color-text);
		font-family: var(--font-display);
		font-size: 1.5rem;
	}
	
	.logo-icon {
		color: var(--color-primary);
		font-size: 1.8rem;
	}
	
	nav {
		display: flex;
		gap: var(--space-md);
	}
	
	.nav-link {
		padding: var(--space-sm) var(--space-md);
		border-radius: var(--radius-sm);
		color: var(--color-text-muted);
		font-size: 0.95rem;
		transition: all 0.2s ease;
	}
	
	.nav-link:hover {
		color: var(--color-text);
		background: var(--color-bg-hover);
	}
	
	.nav-link.active {
		color: var(--color-primary);
		background: var(--color-primary-subtle);
	}
	
	.header-actions {
		display: flex;
		align-items: center;
		gap: var(--space-md);
	}
	
	.user-menu {
		display: flex;
		align-items: center;
		gap: var(--space-md);
	}
	
	.avatar-link {
		display: flex;
		transition: transform 0.2s ease;
	}
	
	.avatar-link:hover {
		transform: scale(1.05);
	}
	
	.avatar {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		border: 2px solid var(--color-border);
		transition: border-color 0.2s ease;
	}
	
	.avatar-emoji {
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--color-surface);
		font-size: 1.3rem;
	}
	
	.avatar-link:hover .avatar {
		border-color: var(--color-primary);
	}
	
	.settings-btn {
		padding: var(--space-sm);
	}
	
	.settings-btn:hover {
		color: var(--color-primary);
	}
	
	.user-name {
		color: var(--color-text-muted);
		font-size: 0.9rem;
	}
	
	.auth-links {
		display: flex;
		align-items: center;
		gap: var(--space-sm);
	}
	
	main {
		flex: 1;
		max-width: 1400px;
		width: 100%;
		margin: 0 auto;
		padding: var(--space-xl);
	}
	
	@media (max-width: 768px) {
		.header-content {
			flex-wrap: wrap;
			padding: var(--space-md);
		}
		
		nav {
			order: 3;
			width: 100%;
			justify-content: center;
		}
		
		.user-name {
			display: none;
		}
		
		main {
			padding: var(--space-md);
		}
	}
</style>

