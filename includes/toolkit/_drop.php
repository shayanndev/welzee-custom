<?php
// includes/toolkit/_drop.php: shared "drop your image" area. Optional: $dropMultiple (bool), $dropHint (text), $dropAccept.
$__dm = !empty($dropMultiple);
?>
<label class="tk-drop" id="tkDrop">
    <input type="file" id="tkFile" accept="<?php echo e($dropAccept ?? 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml'); ?>"<?php echo $__dm ? ' multiple' : ''; ?> aria-label="Choose <?php echo $__dm ? 'images' : 'an image'; ?>">
    <i class="fa-solid fa-cloud-arrow-up text-3xl text-primary" aria-hidden="true"></i>
    <span class="font-semibold text-secondary">Click to choose <?php echo $__dm ? 'images' : 'an image'; ?>, or drop <?php echo $__dm ? 'them' : 'it'; ?> here</span>
    <span class="text-xs text-gray-500"><?php echo e($dropHint ?? 'PNG, JPG, WebP, GIF or SVG. You can also paste with Ctrl+V.'); ?></span>
</label>
<p id="tkMsg" class="tk-msg" hidden></p>
