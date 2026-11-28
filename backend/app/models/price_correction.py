
"""
Price Correction Model Compatibility Module

The canonical PriceCorrectionRequest model is defined in:
app.models.correction_request

This module re-exports that model to maintain compatibility
with existing imports throughout the application.
"""

from app.models.correction_request import PriceCorrectionRequest

__all__ = ["PriceCorrectionRequest"]
