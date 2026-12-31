<template>
  <div class="brand-logo" aria-label="Anthony Bekhet">ab<span>.</span></div>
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
}

.brand-logo span {
  color: #aabda5;
}
</style>
