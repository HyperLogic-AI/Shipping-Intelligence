"""
Logging Configuration for Shipping Intelligence
Handles both file and console logging with appropriate levels
"""

import logging
import os
from datetime import datetime


def setup_logger(name='shipping_intelligence'):
    """
    Setup logger with file and console handlers
    
    Args:
        name: Logger name
    
    Returns:
        logging.Logger: Configured logger instance
    """
    
    # Create logs directory
    logs_dir = os.path.join(os.path.dirname(__file__), '../logs')
    os.makedirs(logs_dir, exist_ok=True)
    
    # Logger instance
    logger = logging.getLogger(name)
    logger.setLevel(logging.DEBUG)
    
    # Remove existing handlers to avoid duplicates
    if logger.hasHandlers():
        logger.handlers.clear()
    
    # Log file path
    log_file = os.path.join(
        logs_dir, 
        f"shipping_intelligence_{datetime.now().strftime('%Y%m%d')}.log"
    )
    
    # File handler (INFO level and above)
    file_handler = logging.FileHandler(log_file, encoding='utf-8')
    file_handler.setLevel(logging.INFO)
    
    # Console handler (INFO level and above)
    console_handler = logging.StreamHandler()
    console_handler.setLevel(logging.INFO)
    
    # Formatter
    formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    
    file_handler.setFormatter(formatter)
    console_handler.setFormatter(formatter)
    
    # Add handlers to logger
    logger.addHandler(file_handler)
    logger.addHandler(console_handler)
    
    return logger


# Create default logger
logger = setup_logger()
