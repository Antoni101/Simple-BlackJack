<template>
  <a class="brand-logo" href="https://anthony-bekhet.vercel.app/" aria-label="Anthony Bekhet portfolio">ab<span>.</span></a>
</template>

<style scoped>
.brand-logo {
  position: fixed;
  top: 24px;
  left: clamp(20px, 4vw, 40px);
  z-index: 10;
  color: #f0f0ed;
  font-family: 'Space Grotesk', 'Lato-Bold', sans-serif;
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -2px;
  line-height: 1;
  user-select: none;
  text-decoration: none;
  transition: opacity .2s ease, transform .2s ease;
}

.brand-logo:hover { opacity: .85; transform: translateY(-1px); }
.brand-logo:focus-visible { outline: 2px solid #aabda5; outline-offset: 5px; }
.brand-logo span {
  color: #aabda5;
}
</style>
